# StudySpark — Fixed Syllabus-to-Flashcard Generator

## What was fixed
- Fixed JavaScript text-cleaning and line-splitting regular expressions that prevented reliable card generation.
- PDF upload now validates the file, extracts selectable text page by page, and displays useful status/error messages.
- URL import now uses a small local Python server. This avoids the browser CORS restriction that blocked many webpage URLs.
- Added clearer errors for scanned PDFs, login-only pages, unsupported links, and websites that cannot be reached.
- Flashcards are generated from imported or pasted text and saved in this browser.

## Run on Windows (recommended)
1. Extract this ZIP file.
2. Open the extracted `StudySpark_Fixed` folder.
3. Double-click `run_windows.bat`.
4. Wait until the terminal says `StudySpark is running at http://127.0.0.1:5000`.
5. Open Chrome and visit **http://127.0.0.1:5000**.
6. Upload a selectable-text PDF or import a public webpage URL.
7. Wait for the imported text to appear in the notes box.
8. Click **Generate flashcards**.

The first run installs the required Python packages. Keep the terminal window open while using the app.

## Run manually in VS Code
Open a terminal in this folder and run:

```bash
python -m pip install -r requirements.txt
python server.py
```

Then open `http://127.0.0.1:5000`.

## Important notes
- Do not open `index.html` by double-clicking it. URL import needs the local Python server.
- PDF text extraction uses PDF.js from a CDN, so internet access is needed. Scanned/image-only PDFs need OCR; this version reports that clearly rather than silently failing.
- URL import works for publicly accessible HTML pages. Login-protected pages, paywalls, anti-bot systems, and some websites may still block downloads.
- Flashcard creation currently uses simple text-based rules, not a generative AI model. Review the generated cards for accuracy.
- Saved cards are stored in the browser's Local Storage on that device.

## Files
- `index.html` — page structure
- `style.css` — styling
- `script.js` — PDF import, URL import, flashcard generation and review
- `server.py` — local backend for webpage fetching
- `requirements.txt` — Python dependencies
- `run_windows.bat` — Windows startup helper
