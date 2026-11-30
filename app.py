import io
import os
import re
import shutil
import tempfile
import pythoncom
import win32com.client
from flask import Flask, request, render_template, send_file

app = Flask(__name__)
ALLOWED_EXTENSIONS = ('.xls', '.xlsx', '.csv')

def safe_filename(name):
    """Drop any folder part and characters Windows rejects; keeps Arabic and other Unicode names."""
    name = name.replace('\\', '/').split('/')[-1]
    name = re.sub(r'[<>:"|?*\x00-\x1f]', '_', name).rstrip(' .')
    stem, ext = os.path.splitext(name)
    if not ext:  # a name such as ".xlsx" is all extension
        stem, ext = '', stem
    if not stem or re.fullmatch(r'(?i)(con|prn|aux|nul|com\d|lpt\d)', stem.split('.')[0].strip()):
        stem = '_' + stem
    return stem + ext

def convert_excel_to_pdf(input_path, output_path):
    # Initialize COM for the background thread
    pythoncom.CoInitialize() 
    excel = win32com.client.DispatchEx("Excel.Application")
    excel.Visible = False
    excel.DisplayAlerts = False
    
    try:
        wb = excel.Workbooks.Open(input_path)
        
        # Apply settings to EVERY worksheet in the workbook
        for ws in wb.Worksheets:
            ws.PageSetup.Zoom = False
            ws.PageSetup.FitToPagesWide = 1
            ws.PageSetup.FitToPagesTall = 1
            ws.PageSetup.PaperSize = 9 # 9 = xlPaperA4
            ws.PageSetup.CenterHorizontally = True
            ws.PageSetup.CenterVertically = True
            
        # Export as PDF (0 = xlTypePDF)
        wb.ExportAsFixedFormat(0, output_path, 0, True, False)
    finally:
        if 'wb' in locals():
            wb.Close(False)
        excel.Quit()
        pythoncom.CoUninitialize()

@app.route('/', methods=['GET'])
def index():
    return render_template('index.html')

@app.route('/convert', methods=['POST'])
def convert():
    if 'file' not in request.files:
        return "No file uploaded", 400
    
    file = request.files['file']
    if file.filename == '':
        return "No selected file", 400
        
    if file and file.filename.lower().endswith(ALLOWED_EXTENSIONS):
        # A private temporary folder per request, removed when the request ends
        work_dir = tempfile.mkdtemp(prefix='excel2pdf_')
        try:
            input_filename = os.path.join(work_dir, safe_filename(file.filename))
            file.save(input_filename)

            # Name the output PDF
            output_filename = os.path.splitext(input_filename)[0] + ".pdf"

            convert_excel_to_pdf(input_filename, output_filename)
            # Read into memory so the temporary files can be deleted right away
            with open(output_filename, 'rb') as pdf:
                data = io.BytesIO(pdf.read())
            # Send the file back to the user to download
            return send_file(data, mimetype='application/pdf', as_attachment=True,
                             download_name=os.path.basename(output_filename))
        except Exception as e:
            return f"An error occurred: {str(e)}", 500
        finally:
            shutil.rmtree(work_dir, ignore_errors=True)
            
    return "Invalid file type. Please upload an Excel file.", 400

if __name__ == '__main__':
    app.run(debug=False, port=5000)