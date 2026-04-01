# Excel to PDF Web Converter

A simple, fast, and local Flask web application that converts Excel files (`.xls`, `.xlsx`, `.csv`) to PDF documents. 

It utilizes Python's `win32com.client` to automate a local instance of Microsoft Excel, ensuring high-fidelity conversions identical to doing it manually in Excel. The tool automatically configures the page setup for every worksheet to fit standard A4 size and centers the content.

## Features

- **Local Processing**: Keeps all data on your local machine. No cloud uploads required.
- **Auto-Formatting**: Automatically fits every worksheet onto a single page wide/tall (A4 size).
- **Auto-Centering**: Horizontally and vertically centers every worksheet for a professional look. 
- **Easy Execution**: One-click startup via the included `run.bat` file.
- **Format Support**: Supports `.xlsx`, `.xls`, and `.csv` files.

## Prerequisites

Because this tool leverages COM automation to interact with Excel directly, it has the following system requirements:
- **Windows OS**
- **Microsoft Excel** must be installed on the machine.
- **Python 3.7+** added to your system PATH.

## Installation & Usage

1. **Clone or Download** this directory to your local machine.
2. **Double-click `run.bat`**. This automated script will:
   - Install the required Python dependencies (`Flask`, `pywin32`) quietly.
   - Boot up the Flask server in the background.
   - Automatically open your default web browser to the application (`http://127.0.0.1:5000`).
3. **Upload** your Excel file via the web interface.
4. **Convert**: Click "Convert to PDF". The PDF will automatically download when ready.

## Manual Setup (Optional)

If you prefer to run it manually via the terminal:

```bash
# Optional: Create a virtual environment
python -m venv venv
venv\Scripts\activate

# Install dependencies (or pip install Flask pywin32)
pip install -r requirements.txt

# Run the app
python app.py
```
Then navigate to `http://127.0.0.1:5000` in your web browser.

## How it works

The core logic uses the `win32com` library to open Excel in the background (headless mode), iterates through all worksheets to apply the `PageSetup` properties (Zoom=False, FitToPagesWide=1, PaperSize=xlPaperA4, etc.), and exports the finalized workbook directly to a PDF format.
