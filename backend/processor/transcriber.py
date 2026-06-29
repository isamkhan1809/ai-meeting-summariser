import os
import tempfile
import whisper
from fastapi import UploadFile

_model = None


def _get_model():
    global _model
    if _model is None:
        _model = whisper.load_model("base")
    return _model


def transcribe_audio(file_path: str) -> str:
    """Transcribe an audio file using OpenAI Whisper base model."""
    model = _get_model()
    result = model.transcribe(file_path)
    return result["text"].strip()


async def save_upload(upload_file: UploadFile) -> str:
    """Save an uploaded file to a temporary directory and return the path."""
    suffix = os.path.splitext(upload_file.filename or "audio")[1] or ".wav"
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
    try:
        contents = await upload_file.read()
        tmp.write(contents)
        tmp.flush()
    finally:
        tmp.close()
    return tmp.name
