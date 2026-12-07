from threading import Lock

from llama_index.core import SimpleDirectoryReader, VectorStoreIndex
from llama_index.core.node_parser import SentenceSplitter
from llama_index.embeddings.huggingface import HuggingFaceEmbedding

from ..infrastructure.document_store import save_index

_embed_model = None
_embed_model_lock = Lock()


class DocumentReadError(ValueError):
    pass


def _get_embed_model():
    global _embed_model
    with _embed_model_lock:
        if _embed_model is None:
            _embed_model = HuggingFaceEmbedding(model_name="BAAI/bge-small-en-v1.5")
        return _embed_model


def process_document(file_path: str) -> str:
    try:
        documents = SimpleDirectoryReader(
            input_files=[file_path], raise_on_error=True
        ).load_data()
    except Exception as exc:
        raise DocumentReadError("The file could not be read. Try another PDF, DOCX, or TXT file.") from exc

    documents = [document for document in documents if document.text.strip()]
    if not documents:
        raise DocumentReadError("The file has no readable text. Scanned PDFs need a text layer.")

    splitter = SentenceSplitter(chunk_size=512, chunk_overlap=50)
    nodes = splitter.get_nodes_from_documents(documents)
    index = VectorStoreIndex(nodes, embed_model=_get_embed_model())

    return save_index(index)
