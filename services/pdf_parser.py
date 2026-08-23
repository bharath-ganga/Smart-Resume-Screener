"""
services/pdf_parser.py — Extract plain text from PDF or TXT files.

Uses PyMuPDF (fitz) for robust PDF text extraction.
Falls back gracefully on invalid, encrypted, or image-only PDFs.
"""
import os
try:
    import pymupdf as fitz  # PyMuPDF >= 1.25 (preferred)
except ImportError:
    import fitz  # PyMuPDF < 1.25 (legacy)



class PDFParserError(Exception):
    """Raised when text cannot be extracted from a file."""


def extract_text(filepath: str) -> str:
    """
    Extract all text from a PDF or TXT file.

    Parameters
    ----------
    filepath : str
        Absolute path to the file on disk.

    Returns
    -------
    str
        Extracted text content (stripped).

    Raises
    ------
    PDFParserError
        On unreadable, empty, or unsupported files.
    """
    if not os.path.exists(filepath):
        raise PDFParserError(f"File not found: {filepath}")

    ext = os.path.splitext(filepath)[1].lower()

    # ── Plain text files ───────────────────────────────────────────────────────
    if ext == ".txt":
        try:
            with open(filepath, "r", encoding="utf-8", errors="replace") as f:
                text = f.read()
        except OSError as e:
            raise PDFParserError(f"Cannot read text file: {e}") from e
        if not text.strip():
            raise PDFParserError("Text file is empty.")
        return text.strip()

    # ── PDF files ──────────────────────────────────────────────────────────────
    if ext == ".pdf":
        try:
            doc = fitz.open(filepath)
        except Exception as e:
            raise PDFParserError(f"Cannot open PDF: {e}") from e

        if doc.is_encrypted:
            raise PDFParserError("PDF is encrypted/password-protected.")

        pages_text = []
        for page_num in range(len(doc)):
            try:
                page = doc.load_page(page_num)
                pages_text.append(page.get_text("text"))
            except Exception:
                # Skip unreadable pages gracefully
                pages_text.append("")

        doc.close()

        full_text = "\n".join(pages_text).strip()
        if not full_text:
            raise PDFParserError(
                "No extractable text found. The PDF may contain only scanned images."
            )
        return full_text

    raise PDFParserError(f"Unsupported file type: {ext}. Only PDF and TXT are allowed.")
