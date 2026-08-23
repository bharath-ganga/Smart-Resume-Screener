"""
tests/test_pdf_parser.py — Unit tests for PDF/TXT text extraction.
"""
import os
import pytest
from app import create_app
from services.pdf_parser import extract_text, PDFParserError

SAMPLE_DIR = os.path.join(os.path.dirname(__file__), "sample_data")


@pytest.fixture
def app_ctx():
    app = create_app("testing")
    with app.app_context():
        yield


def test_extract_txt_file(app_ctx):
    """Should extract text from a valid TXT file."""
    filepath = os.path.join(SAMPLE_DIR, "sample_resume_1.txt")
    text = extract_text(filepath)
    assert isinstance(text, str)
    assert len(text) > 50
    assert "Python" in text or "experience" in text.lower()


def test_extract_txt_file_2(app_ctx):
    """Should extract text from the second sample resume."""
    filepath = os.path.join(SAMPLE_DIR, "sample_resume_2.txt")
    text = extract_text(filepath)
    assert isinstance(text, str)
    assert len(text) > 50


def test_nonexistent_file_raises(app_ctx):
    """Should raise PDFParserError for missing files."""
    with pytest.raises(PDFParserError, match="File not found"):
        extract_text("/nonexistent/path/resume.pdf")


def test_unsupported_extension_raises(app_ctx, tmp_path):
    """Should raise PDFParserError for unsupported file types."""
    bad_file = tmp_path / "resume.docx"
    bad_file.write_bytes(b"fake docx content")
    with pytest.raises(PDFParserError, match="Unsupported file type"):
        extract_text(str(bad_file))


def test_empty_txt_raises(app_ctx, tmp_path):
    """Should raise PDFParserError for empty TXT files."""
    empty = tmp_path / "empty.txt"
    empty.write_text("")
    with pytest.raises(PDFParserError, match="empty"):
        extract_text(str(empty))
