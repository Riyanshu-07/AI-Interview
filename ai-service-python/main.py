import base64
import io
import json
import os
import struct
import wave
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from google import genai
from google.genai import types
from pydantic import BaseModel, Field

load_dotenv()

app = FastAPI(
    title="AI Interview Simulator - Python AI Service",
    description="FastAPI microservice handling adaptive question generation, 5-category rubric evaluation, speech transcription, TTS, and camera framing analysis.",
    version="2.0.0",
)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
TEXT_MODEL = os.getenv("GEMINI_TEXT_MODEL", "gemini-2.5-flash")
TRANSCRIBE_MODEL = os.getenv("GEMINI_TRANSCRIBE_MODEL", "gemini-2.5-flash")
TTS_MODEL = os.getenv("GEMINI_TTS_MODEL", "gemini-2.5-flash-preview-tts")

MIN_QUESTIONS = 3
MAX_QUESTIONS = 10

Difficulty = Literal["BEGINNER", "INTERMEDIATE", "ADVANCED"]
InterviewType = Literal["TECHNICAL", "HR", "BEHAVIORAL", "MIXED"]
ExperienceLevel = Literal["ENTRY", "MID", "SENIOR", "LEAD"]


def get_ai_client() -> genai.Client:
    if not GEMINI_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="GEMINI_API_KEY is not configured for the Python AI service.",
        )
    return genai.Client(api_key=GEMINI_API_KEY)


def pcm16_to_wav(pcm_bytes: bytes, sample_rate: int = 24000, channels: int = 1) -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(channels)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_bytes)
    return buf.getvalue()


class StartInterviewRequest(BaseModel):
    role: str = Field(min_length=1, max_length=120)
    difficulty: Difficulty = "BEGINNER"
    experience_level: ExperienceLevel = "MID"
    interview_type: InterviewType = "TECHNICAL"
    target_question_count: int = Field(default=5, ge=MIN_QUESTIONS, le=MAX_QUESTIONS)
    programming_language: str | None = None
    job_description: str | None = None
    resume_summary: str | None = None


class AdaptiveAnswerRequest(BaseModel):
    role: str = Field(min_length=1, max_length=120)
    question: str = Field(min_length=1)
    answer: str = Field(min_length=1)
    difficulty: Difficulty
    experience_level: ExperienceLevel = "MID"
    interview_type: InterviewType = "TECHNICAL"
    target_question_count: int = Field(default=5, ge=MIN_QUESTIONS, le=MAX_QUESTIONS)
    programming_language: str | None = None
    job_description: str | None = None
    resume_summary: str | None = None
    question_number: int = Field(ge=1)
    previous_questions: list[str] = Field(default_factory=list)
    previous_answers: list[str] = Field(default_factory=list)


class AdaptiveEvaluationSchema(BaseModel):
    score: int = Field(ge=0, le=100)
    relevance: int = Field(ge=0, le=100)
    technical_accuracy: int = Field(ge=0, le=100)
    technical_knowledge: int = Field(ge=0, le=100)
    problem_solving: int = Field(ge=0, le=100)
    communication: int = Field(ge=0, le=100)
    conceptual_understanding: int = Field(ge=0, le=100)
    strengths: list[str]
    improvements: list[str]
    feedback: str
    better_approach: str
    highlighted_keywords: list[str]
    missing_concepts: list[str]
    ideal_answer_outline: str
    suggested_difficulty: Difficulty
    next_question: str | None = None
    next_difficulty: Difficulty
    completed: bool
    completion_reason: str


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)


class PoseAnalysis(BaseModel):
    detected: bool
    shoulders_visible: bool
    shoulder_tilt_degrees: float | None = None
    posture_indicator: str


class FaceAnalysis(BaseModel):
    detected: bool
    gaze_direction: str
    mouth_open_indicator: float | None = None
    smile_landmark_indicator: float | None = None


class VisualSchema(BaseModel):
    pose_analysis: PoseAnalysis
    face_analysis: FaceAnalysis


@app.get("/health")
def health_check():
    """Return active Gemini model configuration and readiness status."""
    return {
        "status": "Python AI service is running",
        "text_model": TEXT_MODEL,
        "transcribe_model": TRANSCRIBE_MODEL,
        "tts_model": TTS_MODEL,
        "configured": bool(GEMINI_API_KEY),
    }


@app.post("/interview/start")
def start_adaptive_interview(request: StartInterviewRequest):
    """Generate the opening question tailored to role, experience level, and difficulty."""
    if not request.role.strip():
        raise HTTPException(status_code=400, detail="Job role is required")

    client = get_ai_client()
    system_instruction = (
        "You are an experienced senior technical & behavioral interviewer.\n"
        "Generate ONLY ONE opening interview question tailored to the role, interview type, "
        "experience level, and difficulty. Output plain question text only."
    )
    prompt = (
        f"Job role: {request.role.strip()}\n"
        f"Interview type: {request.interview_type}\n"
        f"Experience level: {request.experience_level}\n"
        f"Starting difficulty: {request.difficulty}\n"
        f"Planned questions: {request.target_question_count}\n"
    )
    if request.programming_language:
        prompt += f"Programming language: {request.programming_language}\n"
    if request.job_description:
        prompt += f"Job description:\n{request.job_description[:3000]}\n"
    if request.resume_summary:
        prompt += f"Candidate resume / background:\n{request.resume_summary[:3500]}\n"
    prompt += "\nGenerate the opening interview question."

    response = client.models.generate_content(
        model=TEXT_MODEL,
        contents=prompt,
        config=types.GenerateContentConfig(system_instruction=system_instruction),
    )
    question_text = (response.text or "").strip()
    if not question_text:
        raise HTTPException(status_code=502, detail="AI could not generate the first question")

    return {
        "role": request.role.strip(),
        "difficulty": request.difficulty,
        "question_number": 1,
        "question": question_text,
        "completed": False,
    }


@app.post("/interview/submit-answer")
def submit_adaptive_answer(request: AdaptiveAnswerRequest):
    """Score a candidate answer across five rubric dimensions and return the adaptive next step."""
    if request.question_number > MAX_QUESTIONS:
        raise HTTPException(status_code=400, detail="Maximum question limit reached")

    client = get_ai_client()
    system_instruction = (
        "You are an experienced senior interviewer and fair evaluator.\n"
        "Score overall quality (0-100) and each category independently: technical_knowledge, "
        "problem_solving, communication, relevance, conceptual_understanding.\n"
        "Never fabricate metrics or claim to measure confidence from text alone.\n"
        "Return structured JSON matching the schema and generate one non-duplicate next_question when continuing."
    )
    user_prompt = (
        f"Job role: {request.role}\n"
        f"Interview type: {request.interview_type}\n"
        f"Experience level: {request.experience_level}\n"
        f"Current difficulty: {request.difficulty}\n"
        f"Question {request.question_number} of {request.target_question_count}\n"
        f"Previous questions: {json.dumps(request.previous_questions)}\n"
        f"Previous answers: {json.dumps(request.previous_answers)}\n"
        f"Current question: {request.question}\n"
        f"Candidate answer: {request.answer}\n"
    )
    if request.programming_language:
        user_prompt += f"Programming language: {request.programming_language}\n"

    response = client.models.generate_content(
        model=TEXT_MODEL,
        contents=user_prompt,
        config=types.GenerateContentConfig(
            system_instruction=system_instruction,
            response_mime_type="application/json",
            response_schema=AdaptiveEvaluationSchema,
        ),
    )
    if not response.text:
        raise HTTPException(status_code=502, detail="AI returned an empty evaluation")

    result = AdaptiveEvaluationSchema.model_validate_json(response.text)

    target = max(MIN_QUESTIONS, min(MAX_QUESTIONS, request.target_question_count))
    if request.question_number >= MAX_QUESTIONS or request.question_number >= target:
        result.completed = True
        result.next_question = None
        if not result.completion_reason:
            result.completion_reason = f"Completed {request.question_number} planned interview questions."
    elif request.question_number < MIN_QUESTIONS:
        result.completed = False

    if not result.completed and not (result.next_question or "").strip():
        fallback = client.models.generate_content(
            model=TEXT_MODEL,
            contents=(
                f"Generate one non-duplicate follow-up interview question for {request.role} "
                f"at {result.next_difficulty} level. Previously asked: {json.dumps(request.previous_questions)}"
            ),
        )
        result.next_question = (fallback.text or "").strip() or None

    return result.model_dump()


@app.post("/analyze/chunk")
async def transcribe_audio_chunk(chunk: UploadFile = File(...)):
    """Transcribe an uploaded audio recording chunk into a verbatim candidate transcript."""
    data = await chunk.read()
    if not data:
        raise HTTPException(status_code=400, detail="Audio recording cannot be empty")

    client = get_ai_client()
    mime_type = chunk.content_type or "audio/webm"
    response = client.models.generate_content(
        model=TRANSCRIBE_MODEL,
        contents=[
            types.Part.from_bytes(data=data, mime_type=mime_type),
            "Transcribe the candidate spoken interview answer accurately. Return only the verbatim transcript.",
        ],
    )
    return {
        "message": "Transcription completed",
        "filename": chunk.filename or "recording.webm",
        "contentType": mime_type,
        "sizeBytes": len(data),
        "transcript": (response.text or "").strip(),
        "language": "en",
    }


@app.post("/synthesize/speech")
def synthesize_speech(request: SpeechRequest):
    """Convert interviewer prompt text into 24 kHz mono WAV audio."""
    client = get_ai_client()
    response = client.models.generate_content(
        model=TTS_MODEL,
        contents=f"Read this interview question aloud clearly and naturally:\n\n{request.text.strip()}",
        config=types.GenerateContentConfig(
            response_modalities=["AUDIO"],
            speech_config=types.SpeechConfig(
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name="Kore")
                )
            ),
        ),
    )

    audio_part = None
    if response.candidates:
        for part in response.candidates[0].content.parts:
            if part.inline_data and part.inline_data.data:
                audio_part = part.inline_data
                break

    if audio_part is None:
        raise HTTPException(status_code=502, detail="TTS service did not return audio")

    raw_bytes = (
        audio_part.data
        if isinstance(audio_part.data, bytes)
        else base64.b64decode(audio_part.data)
    )
    mime = (audio_part.mime_type or "").lower()
    if "wav" in mime:
        wav_bytes = raw_bytes
    else:
        wav_bytes = pcm16_to_wav(raw_bytes, sample_rate=24000, channels=1)

    return Response(content=wav_bytes, media_type="audio/wav")


@app.post("/analyze/visual")
async def analyze_visual_frame(
    frame: UploadFile = File(...),
    width: int = Form(640),
    height: int = Form(480),
):
    """Inspect a single webcam frame for visible posture and gaze framing alignment only."""
    data = await frame.read()
    if not data:
        raise HTTPException(status_code=400, detail="Camera frame cannot be empty")

    client = get_ai_client()
    mime_type = frame.content_type or "image/jpeg"
    prompt = (
        "Analyze this single webcam frame objectively for visible posture and gaze geometry.\n"
        "Return strictly structured indicators for pose_analysis and face_analysis.\n"
        "Do NOT infer personality, honesty, or emotion. Report visible framing and alignment only."
    )
    response = client.models.generate_content(
        model=TEXT_MODEL,
        contents=[types.Part.from_bytes(data=data, mime_type=mime_type), prompt],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=VisualSchema,
        ),
    )
    if not response.text:
        raise HTTPException(status_code=502, detail="Visual analysis returned empty output")

    parsed = VisualSchema.model_validate_json(response.text)
    return {
        "frameWidth": width,
        "frameHeight": height,
        "poseAnalysis": {
            "detected": parsed.pose_analysis.detected,
            "shouldersVisible": parsed.pose_analysis.shoulders_visible,
            "shoulderTiltDegrees": parsed.pose_analysis.shoulder_tilt_degrees,
            "postureIndicator": parsed.pose_analysis.posture_indicator,
        },
        "faceAnalysis": {
            "detected": parsed.face_analysis.detected,
            "gazeDirection": parsed.face_analysis.gaze_direction,
            "mouthOpenIndicator": parsed.face_analysis.mouth_open_indicator,
            "smileLandmarkIndicator": parsed.face_analysis.smile_landmark_indicator,
        },
        "limitations": [
            "Results describe visible landmarks and approximate alignment only.",
            "A single frame cannot establish sustained posture or gaze behavior.",
            "Facial geometry and gaze estimates do not indicate confidence, honesty, personality, or intent.",
        ],
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=int(os.getenv("PORT", "8000")), reload=True)
