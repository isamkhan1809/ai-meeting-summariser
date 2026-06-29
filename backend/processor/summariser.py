import os
import json
import re
import anthropic

SYSTEM_PROMPT = """You are an expert meeting analyst. Given a meeting transcript, you extract structured insights and return them as a single valid JSON object — no markdown, no code fences, just raw JSON.

The JSON must conform exactly to this schema:
{
  "one_paragraph_summary": "<string: concise paragraph summarising the meeting>",
  "decisions": ["<string>", ...],
  "action_items": [
    {"owner": "<string>", "task": "<string>", "due_date": "<string or null>"},
    ...
  ],
  "open_questions": ["<string>", ...],
  "attendee_count_estimate": <integer>,
  "meeting_type": "<one of: standup | planning | retrospective | general>",
  "key_topics": ["<string>", ...],
  "sentiment": "<one of: positive | neutral | tense>"
}

Rules:
- decisions: concrete choices made during the meeting
- action_items: tasks assigned to specific people (owner may be "Unknown" if unclear)
- open_questions: unresolved questions that need follow-up
- attendee_count_estimate: best guess from context; use 0 if completely unclear
- meeting_type: choose the single best fit
- key_topics: up to 8 short topic labels
- sentiment: overall tone of the meeting
- Return ONLY valid JSON. No extra text."""


def summarise_meeting(transcript: str) -> dict:
    """Call Claude to extract structured meeting insights from a transcript."""
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        raise ValueError(
            "ANTHROPIC_API_KEY environment variable is not set. "
            "Export it before starting the server."
        )

    client = anthropic.Anthropic(api_key=api_key)

    user_message = f"Here is the meeting transcript:\n\n{transcript}"

    message = client.messages.create(
        model="claude-3-5-sonnet-20241022",
        max_tokens=2048,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_message}],
    )

    raw = message.content[0].text.strip()

    # Strip any accidental markdown code fences
    raw = re.sub(r"^```(?:json)?\s*", "", raw)
    raw = re.sub(r"\s*```$", "", raw)
    raw = raw.strip()

    try:
        data = json.loads(raw)
    except json.JSONDecodeError as e:
        raise ValueError(f"Claude returned invalid JSON: {e}\n\nRaw response:\n{raw}")

    # Validate required keys and coerce types
    required_keys = [
        "one_paragraph_summary",
        "decisions",
        "action_items",
        "open_questions",
        "attendee_count_estimate",
        "meeting_type",
        "key_topics",
        "sentiment",
    ]
    for key in required_keys:
        if key not in data:
            data[key] = _default_for(key)

    # Coerce attendee_count_estimate to int
    try:
        data["attendee_count_estimate"] = int(data["attendee_count_estimate"])
    except (TypeError, ValueError):
        data["attendee_count_estimate"] = 0

    # Ensure lists are actually lists
    for list_key in ("decisions", "action_items", "open_questions", "key_topics"):
        if not isinstance(data[list_key], list):
            data[list_key] = []

    # Validate meeting_type
    valid_types = {"standup", "planning", "retrospective", "general"}
    if data.get("meeting_type") not in valid_types:
        data["meeting_type"] = "general"

    # Validate sentiment
    valid_sentiments = {"positive", "neutral", "tense"}
    if data.get("sentiment") not in valid_sentiments:
        data["sentiment"] = "neutral"

    return data


def _default_for(key: str):
    defaults = {
        "one_paragraph_summary": "",
        "decisions": [],
        "action_items": [],
        "open_questions": [],
        "attendee_count_estimate": 0,
        "meeting_type": "general",
        "key_topics": [],
        "sentiment": "neutral",
    }
    return defaults.get(key, None)
