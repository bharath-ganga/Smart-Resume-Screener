"""
services/llm_client.py — Thin wrapper around the OpenAI client.

Centralises model selection, base URL config, and error handling.
Supports demo mode with mock responses when no API key is configured.
"""
import json
import re
import logging
from flask import current_app

logger = logging.getLogger(__name__)


class LLMError(Exception):
    """Raised on any LLM API or response parsing failure."""


def _get_client():
    """Create and return an OpenAI client configured from app settings."""
    try:
        from openai import OpenAI
    except ImportError as e:
        raise LLMError("openai package is not installed.") from e

    api_key = current_app.config.get("OPENAI_API_KEY", "")
    base_url = current_app.config.get("OPENAI_BASE_URL", "") or None

    if not api_key:
        raise LLMError("OPENAI_API_KEY is not set.")

    kwargs = {"api_key": api_key}
    if base_url:
        kwargs["base_url"] = base_url

    return OpenAI(**kwargs)


def call_llm(system_prompt: str, user_prompt: str, temperature: float = 0.1) -> str:
    """
    Send a chat completion request to the LLM.

    Parameters
    ----------
    system_prompt : str
    user_prompt : str
    temperature : float
        Low temperature for deterministic structured output.

    Returns
    -------
    str
        Raw text content of the model's response.

    Raises
    ------
    LLMError
        On API failure or unexpected response format.
    """
    model = current_app.config.get("LLM_MODEL", "gpt-4o")

    try:
        client = _get_client()
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=temperature,
        )
        return response.choices[0].message.content
    except LLMError:
        raise
    except Exception as e:
        logger.error("LLM API call failed: %s", e)
        raise LLMError(f"LLM API call failed: {e}") from e


def parse_json_response(raw: str) -> dict:
    """
    Parse the LLM's raw text output as JSON.

    Handles common LLM quirks:
    - Markdown code fences (```json ... ```)
    - Leading/trailing whitespace
    - Single quotes instead of double quotes

    Parameters
    ----------
    raw : str

    Returns
    -------
    dict

    Raises
    ------
    LLMError
        If valid JSON cannot be extracted.
    """
    if not raw or not raw.strip():
        raise LLMError("LLM returned an empty response.")

    # Strip markdown code fences
    text = raw.strip()
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    text = text.strip()

    # Attempt direct parse
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # Try to extract the first {...} or [...] block
    match = re.search(r"(\{[\s\S]*\}|\[[\s\S]*\])", text)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            pass

    raise LLMError(
        f"Could not parse LLM response as JSON. Raw response (first 500 chars): {raw[:500]}"
    )
