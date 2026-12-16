# Paidagogos

Paidagogos is an AI study companion for asking questions, reviewing course notes, and returning to earlier conversations. Use it to work through a confusing concept, prepare for an exam, or find what your notes say about a topic.

## Features

- **Study chat** uses Groq’s `openai/gpt-oss-20b` model and a tutoring prompt to provide explanations, examples, and hints. Responses render Markdown and LaTeX equations.
- **Ask your notes** supports PDF, DOCX, and TXT files. Paidagogos retrieves relevant passages and returns excerpts it can verify against the uploaded text. Scanned PDFs need a readable text layer.
- **Quick Search** uses Tavily to find web answers or relevant excerpts and displays links to the sources. Each message can use either Quick Search or an uploaded document.
- **Conversation history** lets you filter saved chats by title and reopen their messages.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | HTML, vanilla JavaScript, Tailwind CSS, Markdown-it, KaTeX, GSAP, Lenis |
| Backend | Python, FastAPI, Uvicorn |
| AI and search | Groq, LangChain, LangGraph, Tavily |
| Document retrieval | LlamaIndex, `BAAI/bge-small-en-v1.5` embeddings |
| Persistence | PostgreSQL, SQLAlchemy, Alembic, LangGraph `PostgresSaver` |

## Local setup

Use Python 3.12, a running PostgreSQL server, and a Groq API key. A Tavily API key is optional and enables Quick Search. Node.js and npm are needed only to rebuild the Tailwind stylesheet.

### 1. Clone the repository and create a virtual environment

```bash
git clone https://github.com/Hamza139617/resume_project.git
cd resume_project
python -m venv BACKEND/paidagogas_venv
```

**Windows PowerShell**

```powershell
.\BACKEND\paidagogas_venv\Scripts\Activate.ps1
```

**macOS or Linux**

```bash
source BACKEND/paidagogas_venv/bin/activate
```

Install the backend dependencies after activating the environment.

```bash
python -m pip install -r BACKEND/requirements.txt
```

### 2. Set up PostgreSQL and environment variables

Create an empty PostgreSQL database named `paidagogos` using pgAdmin or `psql`. The database account needs permission to create tables for Alembic migrations and LangGraph checkpoints.

Create a `.env` file in the repository root and replace the placeholder values with your own.

```dotenv
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@127.0.0.1:5432/paidagogos
Groq_Token=YOUR_GROQ_API_KEY

# Optional for Quick Search
# TAVILY_API_KEY=YOUR_TAVILY_API_KEY
```

Keep the exact spelling `Groq_Token`. Use a `postgresql://` URL because both SQLAlchemy and the LangGraph checkpoint pool read `DATABASE_URL`.

### 3. Start the backend

From the repository root, with the virtual environment active, run:

```bash
python -m alembic upgrade head
python -m uvicorn BACKEND.app:app --reload
```

The interactive API documentation is available at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

### 4. Start the frontend

In a second terminal, run this from the repository root:

```bash
python -m http.server 5500 --bind 127.0.0.1 --directory FRONTEND
```

Open [http://127.0.0.1:5500](http://127.0.0.1:5500). The API base URL is defined in [`FRONTEND/Js/Api/config.js`](FRONTEND/Js/Api/config.js). If you serve the frontend from a different origin, add it to the CORS list in [`BACKEND/app.py`](BACKEND/app.py).

### Rebuild Tailwind CSS

The compiled stylesheet is included in the repository. If you edit frontend styles, run these commands from `FRONTEND`:

```bash
npm ci
npx @tailwindcss/cli -i ./Css/input.css -o ./Css/output.css --watch
```

## How it works

The browser sends requests to FastAPI. LangGraph routes each message to study chat, document retrieval, or Quick Search. SQLAlchemy stores conversation metadata in PostgreSQL, while LangGraph’s `PostgresSaver` stores message history.

For document questions, LlamaIndex splits uploaded text into chunks and retrieves relevant passages using local embeddings. The embedding model downloads on first use if it’s missing from the local cache.

| Path | Responsibility |
| --- | --- |
| [`FRONTEND/`](FRONTEND/) | Landing page, chat, history, and account interface |
| [`BACKEND/App/Modules/Chat/`](BACKEND/App/Modules/Chat/) | Chat and conversation endpoints, models, and persistence |
| [`BACKEND/App/Modules/AI/`](BACKEND/App/Modules/AI/) | LangGraph routing, prompts, and Tavily search |
| [`BACKEND/App/Modules/Documents/`](BACKEND/App/Modules/Documents/) | File upload, text extraction, and document retrieval |
| [`DATABASE/migrations/`](DATABASE/migrations/) | Alembic database migrations |

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/conversations` | Create a conversation with an optional title |
| `GET` | `/conversations` | List saved conversations |
| `GET` | `/conversations/{conversation_id}/messages` | Retrieve messages and saved web sources |
| `POST` | `/chat` | Send a message with an optional `document_id` or `web_search` flag |
| `POST` | `/documents/upload` | Upload a multipart `file` and receive a `document_id` |

## Project status

Paidagogos is a local-development prototype. The account page is a UI prototype, and authentication and per-user access controls are pending.

Conversation history survives backend restarts. Uploaded files are saved in `uploads/`, but their search indexes live in memory. After a backend restart or reload, upload the document again to ask more questions about it.

The longer-term goal is to help learners build personalized study roadmaps and track their progress.
