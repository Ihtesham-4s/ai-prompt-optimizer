"""
optimizer.py
------------
Core logic for interacting with the Google Gemini API.
Handles prompt construction, API calls, response parsing, and error handling.
"""

import json
import re
import os
import google.generativeai as genai
from dotenv import load_dotenv

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

load_dotenv()

# Category-specific guidance injected into the system prompt
CATEGORY_CONTEXT: dict[str, str] = {
    "General": "The prompt should be clear, specific, and concise for any general AI task.",
    "Content Writing": "Focus on tone, audience, style, length, format, and creative direction.",
    "Marketing": "Emphasise target audience, brand voice, call-to-action, and conversion goals.",
    "Coding": "Include programming language, constraints, edge cases, expected input/output, and code style.",
    "Research": "Define research scope, required sources, depth of analysis, and expected format.",
    "Business": "Clarify business context, stakeholders, objectives, KPIs, and decision criteria.",
    "Social Media": "Define platform, character limits, hashtag strategy, tone, and engagement goal.",
}

# ---------------------------------------------------------------------------
# Gemini client initialisation
# ---------------------------------------------------------------------------

def init_gemini() -> genai.GenerativeModel:
    """
    Initialise and return the Gemini GenerativeModel client.

    Returns:
        A configured GenerativeModel instance.
    Raises:
        ValueError: If the GEMINI_API_KEY environment variable is missing.
    """
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise ValueError("GEMINI_API_KEY environment variable is missing or empty.")
    genai.configure(api_key=api_key)
    return genai.GenerativeModel("gemini-2.5-flash")


# ---------------------------------------------------------------------------
# System prompt builder
# ---------------------------------------------------------------------------

def build_system_prompt(category: str, original_word_count: int) -> str:
    """
    Build a strong system prompt that instructs Gemini to act as an expert
    prompt engineer and return a structured JSON response.

    Args:
        category: The selected prompt category.
        original_word_count: Word count of the original prompt, used to
                             guide conciseness of the optimised output.

    Returns:
        The complete system prompt string.
    """
    category_hint = CATEGORY_CONTEXT.get(category, CATEGORY_CONTEXT["General"])

    # Target word count guidance: optimised prompt should stay within 30% of original
    target_max = max(50, int(original_word_count * 1.30))

    return f"""You are an elite AI Prompt Engineer specialising in writing precise, \
high-impact prompts for large language models.

Your task: transform the user's raw prompt into a BETTER version — not a LONGER one.
A great prompt is CONCISE and SPECIFIC, not padded with extra words.

Apply these principles to IMPROVE QUALITY (not increase length):
1. **Clarify Objective** – Make the goal unambiguous in as few words as possible.
2. **Add Essential Context** – Include only context that genuinely changes the output.
3. **Specify Audience if Missing** – One short phrase is enough (e.g. "for beginners").
4. **Define Output Format** – Only if the original is silent on this; keep it brief.
5. **Improve Specificity** – Replace vague words with concrete ones (no padding).
6. **Remove Redundancy** – Cut filler words, repetition, and unnecessary hedging.
7. **Assign Role Only When Helpful** – "Act as X" where it meaningfully changes output.

Category context: {category_hint}

⚠️ WORD COUNT CONSTRAINT: The original prompt is approximately {original_word_count} words.
Your optimised_prompt MUST stay within {target_max} words. Optimise for quality, not length.
If the original is already detailed, focus on precision and clarity — do NOT expand it.

CRITICAL – Respond with ONLY valid JSON matching this exact schema. No markdown, no fences:

{{
  "score": <integer 0-100 reflecting quality of the ORIGINAL prompt before optimisation>,
  "optimized_prompt": "<rewritten prompt — concise, precise, powerful; max {target_max} words>",
  "explanation": [
    "<specific weakness 1 found in the original>",
    "<specific weakness 2>",
    "<specific weakness 3>"
  ],
  "suggestions": [
    "<actionable tip 1 to further improve prompting skills>",
    "<actionable tip 2>",
    "<actionable tip 3>"
  ]
}}

Rules:
- score reflects ORIGINAL prompt quality BEFORE optimisation.
- optimized_prompt must be strictly under {target_max} words.
- explanation pinpoints real, specific weaknesses — not generic advice.
- suggestions are forward-looking, practical.
- Return ONLY the JSON object. No preamble. No closing remarks."""


# ---------------------------------------------------------------------------
# Main optimisation function
# ---------------------------------------------------------------------------

def optimize_prompt(
    user_prompt: str,
    category: str,
    model: genai.GenerativeModel,
) -> dict:
    """
    Send the user's prompt to Gemini and return the parsed optimisation result.

    Args:
        user_prompt: The raw prompt entered by the user.
        category: The selected category for context-aware optimisation.
        model: An initialised Gemini GenerativeModel instance.

    Returns:
        A dict with keys: score, optimized_prompt, explanation, suggestions.

    Raises:
        ValueError: If the response JSON is missing required fields.
        RuntimeError: If the API call fails or returns an unparseable response.
    """
    original_word_count = len(user_prompt.split())
    system_prompt = build_system_prompt(category, original_word_count)

    full_prompt = f"""{system_prompt}

---
USER'S ORIGINAL PROMPT:
\"\"\"{user_prompt}\"\"\"
---

Respond with ONLY the JSON object."""

    try:
        response = model.generate_content(full_prompt)
        raw_text: str = response.text.strip()
    except Exception as exc:
        raise RuntimeError(f"Gemini API call failed: {exc}") from exc

    # -----------------------------------------------------------------------
    # Robust JSON extraction – strip markdown fences if present
    # -----------------------------------------------------------------------
    json_text = _extract_json(raw_text)

    try:
        data: dict = json.loads(json_text)
    except json.JSONDecodeError as exc:
        raise RuntimeError(
            f"Could not parse JSON from Gemini response.\n\nRaw response:\n{raw_text}"
        ) from exc

    # -----------------------------------------------------------------------
    # Validate required keys
    # -----------------------------------------------------------------------
    required_keys = {"score", "optimized_prompt", "explanation", "suggestions"}
    missing = required_keys - data.keys()
    if missing:
        raise ValueError(
            f"Gemini response is missing required fields: {missing}\n\nParsed data: {data}"
        )

    # Ensure score is a valid integer in [0, 100]
    try:
        data["score"] = max(0, min(100, int(data["score"])))
    except (TypeError, ValueError):
        data["score"] = 0

    return data


# ---------------------------------------------------------------------------
# Helper: extract a JSON object from a string that may contain markdown
# ---------------------------------------------------------------------------

def _extract_json(text: str) -> str:
    """
    Extract the first JSON object found in a string, removing markdown fences.

    Args:
        text: Raw text that may contain a JSON object.

    Returns:
        A clean JSON string.
    """
    # Remove ```json ... ``` or ``` ... ``` fences
    text = re.sub(r"```(?:json)?\s*", "", text)
    text = re.sub(r"```", "", text)

    # Find the first { ... } block
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if match:
        return match.group(0).strip()
    return text.strip()
