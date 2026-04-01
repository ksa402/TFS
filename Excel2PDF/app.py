import os
import pythoncom
import win32com.client
from flask import Flask, request, render_template, send_file

app = Flask(__name__)
UPLOAD_FOLDER = os.path.abspath('uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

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
        
    if file and file.filename.endswith(('.xls', '.xlsx', '.csv')):
        input_filename = os.path.join(UPLOAD_FOLDER, file.filename)
        file.save(input_filename)
        
        # Name the output PDF
        output_filename = os.path.splitext(input_filename)[0] + ".pdf"
        
        try:
            convert_excel_to_pdf(input_filename, output_filename)
            # Send the file back to the user to download
            return send_file(output_filename, as_attachment=True)
        except Exception as e:
            return f"An error occurred: {str(e)}", 500
            
    return "Invalid file type. Please upload an Excel file.", 400

if __name__ == '__main__':
    app.run(debug=True, port=5000)