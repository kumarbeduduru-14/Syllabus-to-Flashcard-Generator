from flask import Flask, request, jsonify, send_from_directory
from urllib.parse import urlparse
from bs4 import BeautifulSoup
import requests
import socket
import ipaddress
import os

app = Flask(__name__, static_folder=None)
ROOT = os.path.dirname(os.path.abspath(__file__))

def validate_public_url(raw):
    parsed = urlparse(raw)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise ValueError("Enter a valid public http:// or https:// webpage URL.")
    host = parsed.hostname.lower()
    if host in ("localhost",) or host.endswith(".local"):
        raise ValueError("Local network URLs are not allowed.")
    try:
        addresses = socket.getaddrinfo(host, None)
        for item in addresses:
            ip = ipaddress.ip_address(item[4][0])
            if not ip.is_global:
                raise ValueError("This URL does not point to a public website.")
    except socket.gaierror:
        raise ValueError("Website address could not be found. Check the URL.")
    return raw

@app.get("/")
def home():
    return send_from_directory(ROOT, "index.html")

@app.get("/<path:path>")
def static_files(path):
    return send_from_directory(ROOT, path)

@app.post("/api/import-url")
def import_url():
    body = request.get_json(silent=True) or {}
    raw = (body.get("url") or "").strip()
    if not raw:
        return jsonify(error="Please provide a webpage URL."), 400
    try:
        url = validate_public_url(raw)
        response = requests.get(
            url,
            headers={"User-Agent": "Mozilla/5.0 (compatible; StudySpark/1.0)"},
            timeout=20,
            allow_redirects=True
        )
        response.raise_for_status()
        content_type = response.headers.get("Content-Type", "").lower()
        if "html" not in content_type and not response.text.lstrip().lower().startswith(("<!doctype html", "<html")):
            return jsonify(error="This link does not appear to be an HTML webpage. Try a webpage URL, not a file download."), 400
        soup = BeautifulSoup(response.text, "html.parser")
        for tag in soup(["script", "style", "noscript", "nav", "footer", "header", "svg", "form"]):
            tag.decompose()
        main = soup.find("main") or soup.find("article") or soup.body or soup
        text = " ".join(main.stripped_strings)
        if len(text) < 30:
            return jsonify(error="The website returned too little readable text. Copy the page text and paste it into the notes box."), 422
        return jsonify(text=text, title=(soup.title.get_text(" ", strip=True) if soup.title else urlparse(url).hostname))
    except requests.Timeout:
        return jsonify(error="The website took too long to respond. Try again or paste the page text."), 504
    except requests.RequestException:
        return jsonify(error="Could not download this webpage. It may require login or block automated access."), 502
    except ValueError as exc:
        return jsonify(error=str(exc)), 400
    except Exception:
        app.logger.exception("URL import failed")
        return jsonify(error="Unexpected import error. Try another URL or paste the text."), 500

if __name__ == "__main__":
    print("StudySpark is running at http://127.0.0.1:5000")
    app.run(host="127.0.0.1", port=5000, debug=False)
