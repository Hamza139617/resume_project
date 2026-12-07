from fastapi import APIRouter, Depends, Body, HTTPException
from sqlalchemy.orm import Session

from ....Persistence.database import get_db
from ..domain.models.conversation import Conversation
from ..infrastructure.db.repositories.conversation_repository import ConversationRepository
from ..schemas.conversation_schemas import ConversationOut, ChatRequest, MessageOut, ConversationCreate
from ...AI.interface import interface
from ...AI.interface.web_search import WebSearchError

router = APIRouter()

@router.post("/conversations", response_model=ConversationOut)
def create_conversation(payload: ConversationCreate | None = Body(default=None), db: Session = Depends(get_db)):
    repo = ConversationRepository(db)
    title = payload.title if payload and payload.title else "New Chat"
    conversation = Conversation.create_new(title=title)
    return repo.create(conversation)

@router.get("/conversations", response_model=list[ConversationOut])
def list_conversations(db: Session = Depends(get_db)):
    repo = ConversationRepository(db)

    return repo.list_all()

@router.get("/conversations/{conversation_id}/messages", response_model=list[MessageOut], response_model_exclude_none=True)
def get_messages(conversation_id: str):
    return interface.get_conversation_messages(conversation_id)

@router.post("/chat")
def chat_endpoint(request: ChatRequest, db: Session = Depends(get_db)):
    if request.web_search and request.document_id is not None:
        raise HTTPException(status_code=422, detail="Choose either Quick Search or an attached document for this message.")
    if request.web_search and not 1 <= len(request.message.strip()) <= 400:
        raise HTTPException(status_code=422, detail="Quick Search accepts queries of 1–400 characters.")
    try:
        result = interface.run_chat_turn(
            request.message,
            request.conversation_id,
            document_id=request.document_id,
            web_search=request.web_search,
        )
    except WebSearchError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    repo = ConversationRepository(db)
    repo.touch(request.conversation_id)
    response = {"response": result.content}
    if request.web_search:
        response["sources"] = result.additional_kwargs["web_sources"]
    return response
