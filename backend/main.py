from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from llm import build_prompt, call_ollama, check_topic_mismatch
from youtube import get_transcript

app = FastAPI(title="DOit API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class GenerateRequest(BaseModel):
    text: str = ""
    youtube_url: str | None = None
    difficulty: str = "Beginner"
    # The tech stack string e.g. "Language: Python, Framework: FastAPI, Database: PostgreSQL"
    tech_stack: str = "Any"


# This model holds the data needed to check if topics match
class MismatchCheckRequest(BaseModel):
    user_text: str        # What the user typed in the text box
    youtube_url: str      # The YouTube link the user provided
    tech_stack: str = "Any"


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/check-mismatch")
async def check_mismatch(request: MismatchCheckRequest):
    """
    This endpoint checks if the user's text topic and the YouTube video topic
    are related to each other.

    If they are NOT related, we send back a warning so the frontend can show it.
    """

    # Make sure the user gave us both things before we check
    if not request.user_text.strip():
        raise HTTPException(status_code=400, detail="Please provide your study topic text.")

    if not request.youtube_url.strip():
        raise HTTPException(status_code=400, detail="Please provide a YouTube URL.")

    # Step 1: Get the transcript (the text content) of the YouTube video
    try:
        youtube_transcript = get_transcript(request.youtube_url)
    except Exception as error:
        raise HTTPException(status_code=400, detail=f"YouTube error: {str(error)}")

    # Step 2: Call the AI to check if the topics match
    try:
        mismatch_result = await check_topic_mismatch(
            user_text=request.user_text,
            youtube_transcript=youtube_transcript,
            tech_stack=request.tech_stack,
        )
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Mismatch check error: {str(error)}")

    # Step 4: Return the result to the frontend
    # The frontend will use "are_related" to decide whether to show a warning
    return {
        "are_related": mismatch_result.get("are_related", True),
        "similarity_score": mismatch_result.get("similarity_score", 1.0),
        "reason": mismatch_result.get("reason", "Could not determine relationship.")
    }


@app.post("/api/generate")
async def generate_project(request: GenerateRequest):

    if request.youtube_url:
        try:
            input_text = get_transcript(request.youtube_url)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"YouTube error: {str(e)}")

    elif request.text.strip():
        input_text = request.text

    else:
        raise HTTPException(status_code=400, detail="Please provide text or a YouTube link.")

    try:
        prompt = build_prompt(
            text=input_text,
            difficulty=request.difficulty,
            tech_stack=request.tech_stack,
        )
        project = await call_ollama(prompt)

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"AI error: {str(e)}. Make sure Ollama is running and a model is pulled."
        )

    required_fields = ["name", "what_to_build", "requirements", "difficulty", "estimated_time"]
    for field in required_fields:
        if field not in project:
            raise HTTPException(status_code=500, detail=f"AI response was missing the '{field}' field.")

    return project
