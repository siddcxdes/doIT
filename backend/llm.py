import httpx
import json

OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "llama3.2"


def build_mismatch_check_prompt(user_text, youtube_topic, tech_stack):
    """
    Builds a strict prompt asking the AI for a similarity score from 0.0 to 1.0.

    The score means:
    - 1.0 = all inputs are about the exact same thing
    - 0.7+ = related enough, no warning needed
    - below 0.7 = too different, show a warning to the user
    - 0.0 = completely unrelated
    """

    # If the user selected nothing, show "Any (no preference)"
    tech_description = tech_stack if tech_stack and tech_stack != "Any" else "Any (no specific preference)"

    return f"""
You are a strict topic similarity checker. Your only job is to score how well the inputs match each other.

INPUT 1 - What the student says they studied:
"{user_text}"

INPUT 2 - What the YouTube video is about (from its transcript):
"{youtube_topic}"

INPUT 3 - The technology stack the student chose:
{tech_description}

Your task: Give a similarity score from 0.0 to 1.0 measuring how well INPUT 1 and INPUT 2 match each other.
Also consider INPUT 3 as a secondary check. If tech stack is "Any", ignore it.

Scoring guide — be STRICT:
- 1.0: INPUT 1 and INPUT 2 are about the exact same topic. Example: "I learned React hooks" and a React hooks tutorial.
- 0.8: Very similar. Example: "I learned React" and a video about frontend JavaScript frameworks.
- 0.7: Somewhat related, same broad field. Example: "I learned FastAPI" and a video about Python web development.
- 0.5: Loosely related — both programming but different subjects. Example: "I learned Python lists" and a SQL video.
- 0.3: Mostly unrelated. Example: "I learned C++ STL" and a video about PyTorch deep learning.
- 0.1: Completely different subjects. Example: "I learned C++ STL" and a SQL tutorial.
- 0.0: No connection at all. Example: "I learned cooking" and a JavaScript video.

IMPORTANT RULES:
- C++ and Python deep learning (PyTorch) are NOT related → score 0.3 or lower.
- C++ and SQL are NOT related → score 0.2 or lower.
- If inputs are clearly from different fields, score must be 0.3 or lower.
- Do NOT give a high score just because all involve "computers" or "programming".
- Being strict is more important than being generous.

Respond ONLY with this exact JSON format. No markdown. No explanation outside the JSON:
{{
  "similarity_score": 0.25,
  "reason": "One sentence explaining the score."
}}
""".strip()


async def check_topic_mismatch(user_text, youtube_transcript, tech_stack):
    """
    Calls the AI to get a similarity score between 0.0 and 1.0.

    Returns a dictionary with:
    - are_related: True if score >= 0.7, False if below 0.7
    - similarity_score: the score from 0.0 to 1.0
    - reason: plain English explanation
    """

    # Use the first 1000 characters of the transcript
    short_transcript = youtube_transcript[:1000]

    # Build the prompt
    prompt = build_mismatch_check_prompt(
        user_text=user_text,
        youtube_topic=short_transcript,
        tech_stack=tech_stack,
    )

    # The data we send to Ollama
    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "stream": False,
        "format": "json"
    }

    # Call Ollama and wait for the response
    async with httpx.AsyncClient(timeout=90.0) as client:
        response = await client.post(OLLAMA_URL, json=payload)
        response.raise_for_status()

    # Get the raw text the AI returned and convert it to a dictionary
    raw_text = response.json()["response"]

    # Try to parse the JSON the AI returned
    try:
        result = json.loads(raw_text)
    except json.JSONDecodeError:
        # If the AI returned something we can't parse, assume related (safe fallback)
        return {
            "are_related": True,
            "similarity_score": 1.0,
            "reason": "Could not parse AI response."
        }

    # Get the score. If the AI did not return a score, default to 1.0 (assume related)
    score = float(result.get("similarity_score", 1.0))
    reason = result.get("reason", "Could not determine similarity.")

    # Clamp the score to be between 0.0 and 1.0, just in case
    score = max(0.0, min(1.0, score))

    # The threshold: score below 0.7 means topics are too different → show warning
    SIMILARITY_THRESHOLD = 0.7

    if score >= SIMILARITY_THRESHOLD:
        return {
            "are_related": True,
            "similarity_score": score,
            "reason": reason
        }
    else:
        return {
            "are_related": False,
            "similarity_score": score,
            "reason": reason
        }


def build_prompt(text, difficulty, tech_stack):
    """
    Builds the project generation prompt using the flat tech_stack string.
    """

    # If the user selected nothing, tell the AI to choose freely
    if tech_stack and tech_stack != "Any":
        tech_instruction = "The student wants to use the following technologies. Try to use them in the project:"
        tech_description = tech_stack
    else:
        tech_instruction = "The student has no technology preference. Choose the best technologies for the topic."
        tech_description = "Any (no specific preference)"

    return f"""
You are a helpful coding mentor. A student just studied something and needs a practical project idea.

What they learned:
"{text}"

Difficulty: {difficulty}

{tech_instruction}
{tech_description}

Give them ONE detailed project idea. Respond ONLY with valid JSON (no markdown, no explanation, no code blocks).

The JSON must have exactly these fields:
{{
  "name": "Short project name (5 words max)",
  "tagline": "One punchy sentence that sells the project idea",
  "what_to_build": "3-4 sentences explaining what this project is and why it is useful",
  "steps": [
    "Step 1: ...",
    "Step 2: ...",
    "Step 3: ...",
    "Step 4: ...",
    "Step 5: ..."
  ],
  "requirements": [
    "Specific thing to implement 1",
    "Specific thing to implement 2",
    "Specific thing to implement 3",
    "Specific thing to implement 4",
    "Specific thing to implement 5",
    "Specific thing to implement 6"
  ],
  "you_will_learn": [
    "Skill or concept they will practice 1",
    "Skill or concept they will practice 2",
    "Skill or concept they will practice 3"
  ],
  "bonus_challenges": [
    "Harder extra feature they can add 1",
    "Harder extra feature they can add 2"
  ],
  "first_step": "The very first concrete action they should take to start (one sentence)",
  "difficulty": "{difficulty}",
  "estimated_time": "Realistic time estimate e.g. 4-6 hours",
  "tech_stack": "{tech_stack}"
}}

Return ONLY the JSON object, nothing else.
""".strip()


async def call_ollama(prompt):
    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "stream": False,
        "format": "json"
    }
    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(OLLAMA_URL, json=payload)
        response.raise_for_status()
    raw_text = response.json()["response"]
    project = json.loads(raw_text)
    return project
