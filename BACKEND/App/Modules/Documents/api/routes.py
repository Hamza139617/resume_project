import shutil
import uuid
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, HTTPException

from ..application.document_processor import DocumentReadError, process_document

router = APIRouter(prefix="/documents", tags=["documents"])

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".txt"}


@router.post("/upload")
def upload_document(file: UploadFile = File()):
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in SUPPORTED_EXTENSIONS:
        raise HTTPException(status_code=415, detail="Choose a PDF, DOCX, or TXT file.")

    destination = UPLOAD_DIR / f"{uuid.uuid4().hex}{suffix}"
    try:
        with destination.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        document_id = process_document(str(destination))
    except DocumentReadError as exc:
        destination.unlink(missing_ok=True)
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    return {"document_id": document_id}
