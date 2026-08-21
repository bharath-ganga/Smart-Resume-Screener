import io
import logging
import re
from pathlib import Path
from typing import Optional

from pdfminer3.layout import LAParams, LTTextBox
from pdfminer3.pdfpage import PDFPage
from pdfminer3.pdfinterp import PDFResourceManager, PDFPageInterpreter
from pdfminer3.converter import TextConverter

logger = logging.getLogger(__name__)


def extract_text_from_pdf(file_path: str) -> str:
    """Extract raw text from a PDF file using pdfminer3."""
    resource_manager = PDFResourceManager()
    fake_file_handle = io.StringIO()
    converter = TextConverter(resource_manager, fake_file_handle, laparams=LAParams())
    page_interpreter = PDFPageInterpreter(resource_manager, converter)

    try:
        with open(file_path, "rb") as fh:
            for page in PDFPage.get_pages(fh, caching=True, check_extractable=True):
                page_interpreter.process_page(page)
        text = fake_file_handle.getvalue()
    except Exception as e:
        logger.error("PDF extraction error for %s: %s", file_path, e)
        text = ""
    finally:
        converter.close()
        fake_file_handle.close()

    return text.strip()


def extract_text_from_txt(file_path: str) -> str:
    """Read raw text from a .txt file."""
    try:
        return Path(file_path).read_text(encoding="utf-8", errors="ignore").strip()
    except Exception as e:
        logger.error("TXT extraction error for %s: %s", file_path, e)
        return ""


def extract_text(file_path: str) -> str:
    """Auto-detect file type and extract text."""
    ext = Path(file_path).suffix.lower()
    if ext == ".pdf":
        return extract_text_from_pdf(file_path)
    elif ext in (".txt", ".text"):
        return extract_text_from_txt(file_path)
    else:
        logger.warning("Unsupported file type: %s", ext)
        return ""


def clean_text(text: str) -> str:
    """Basic text cleanup — collapse whitespace, remove special chars."""
    text = re.sub(r"\s+", " ", text)
    text = text.replace("\x00", "")
    return text.strip()
