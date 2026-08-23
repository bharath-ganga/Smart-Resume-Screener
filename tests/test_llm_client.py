"""
tests/test_llm_client.py — Unit tests for LLM response parsing and validation.
"""
import pytest
from services.llm_client import parse_json_response, LLMError


def test_parse_valid_json():
    """Should parse a clean JSON string."""
    raw = '{"score": 85, "recommendation": "Shortlisted"}'
    result = parse_json_response(raw)
    assert result["score"] == 85
    assert result["recommendation"] == "Shortlisted"


def test_parse_json_with_markdown_fences():
    """Should strip ```json ... ``` code fences."""
    raw = '```json\n{"score": 72}\n```'
    result = parse_json_response(raw)
    assert result["score"] == 72


def test_parse_json_with_plain_fence():
    """Should strip plain ``` fences."""
    raw = '```\n{"key": "value"}\n```'
    result = parse_json_response(raw)
    assert result["key"] == "value"


def test_parse_json_with_leading_text():
    """Should extract JSON object from text with preamble."""
    raw = 'Here is the analysis:\n{"score": 60, "skills": []}'
    result = parse_json_response(raw)
    assert result["score"] == 60


def test_parse_empty_string_raises():
    """Empty response should raise LLMError."""
    with pytest.raises(LLMError, match="empty"):
        parse_json_response("")


def test_parse_whitespace_only_raises():
    """Whitespace-only response should raise LLMError."""
    with pytest.raises(LLMError, match="empty"):
        parse_json_response("   \n\t  ")


def test_parse_invalid_json_raises():
    """Malformed JSON should raise LLMError."""
    with pytest.raises(LLMError):
        parse_json_response("This is not JSON at all.")


def test_parse_json_list():
    """Should handle top-level JSON arrays too."""
    raw = '[{"name": "Alice"}, {"name": "Bob"}]'
    result = parse_json_response(raw)
    assert isinstance(result, list)
    assert len(result) == 2
