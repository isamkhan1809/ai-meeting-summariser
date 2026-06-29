from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os

from processor.transcriber import transcribe_audio, save_upload
from processor.summariser import summarise_meeting

app = FastAPI(title="AI Meeting Summariser", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TranscriptRequest(BaseModel):
    transcript: str


class UploadTranscriptRequest(BaseModel):
    transcript: str


@app.get("/health")
async def health():
    return {"status": "ok", "service": "ai-meeting-summariser"}


@app.post("/transcribe")
async def transcribe(file: UploadFile = File(...)):
    allowed_types = {"audio/mpeg", "audio/wav", "audio/x-wav", "audio/mp4",
                     "audio/m4a", "audio/ogg", "audio/webm", "audio/flac",
                     "video/mp4", "application/octet-stream"}
    allowed_extensions = {".mp3", ".wav", ".m4a", ".ogg", ".flac", ".webm", ".mp4"}

    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Supported: {', '.join(allowed_extensions)}"
        )

    try:
        file_path = await save_upload(file)
        transcript = transcribe_audio(file_path)
        try:
            os.remove(file_path)
        except Exception:
            pass
        return {"transcript": transcript, "filename": file.filename}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")


@app.post("/summarise")
async def summarise(request: TranscriptRequest):
    if not request.transcript or not request.transcript.strip():
        raise HTTPException(status_code=400, detail="Transcript cannot be empty.")
    try:
        summary = summarise_meeting(request.transcript)
        return summary
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Summarisation failed: {str(e)}")


@app.post("/upload-transcript")
async def upload_transcript(request: UploadTranscriptRequest):
    if not request.transcript or not request.transcript.strip():
        raise HTTPException(status_code=400, detail="Transcript cannot be empty.")
    try:
        summary = summarise_meeting(request.transcript)
        return summary
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Summarisation failed: {str(e)}")
