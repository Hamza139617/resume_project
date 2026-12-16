# Paidagogos

Paidagogos is an AI study companion for asking questions, reviewing course notes, and returning to earlier conversations. Use it to work through a confusing concept, prepare for an exam, or look up what your notes say about a topic.

## Features

- **Study chat** uses Groq’s `openai/gpt-oss-20b` model and a tutoring prompt for explanations, examples, and hints. Chat responses render Markdown and LaTeX equations.
- **Ask your notes** accepts PDF, DOCX, and TXT files. It searches for relevant passages and returns short excerpts it can verify against the uploaded text. Scanned PDFs need a readable text layer.
- **Quick Search** uses Tavily to find a web answer or relevant excerpts, with links to the sources. Choose either Quick Search or a document attachment for a given message.
- **Conversation history** lets you filter saved chats by title and reopen their messages.

## Local setup

You’ll need **Python 3.12**, a running **PostgreSQL** server, and a **Groq API key**. A **Tavily API key** is optional and enables Quick Search. **Node.js and npm** are only needed if you rebuild the Tailwind stylesheet.

### 1. Install backend dependencies

```text
git clone https://github.com/Hamza139617/resume_project.git
cd resume_project
python -m venv BACKEND/paidagogas_venv
```

Activate the environment in your shell.

**Windows PowerShell**

```powershell
.\BACKEND\paidagogas_venv\Scripts\Activate.ps1
```

**macOS or Linux**

```bash
source BACKEND/paidagogas_venv/bin/activate
```

```bash
python -m pip install -r BACKEND/requirements.txt
```

### 2. Configure PostgreSQL and API keys

Create an empty PostgreSQL database named `paidagogos` using pgAdmin or `psql`. The database account needs permission to create tables in that database for Alembic and LangGraph.

Create a `.env` file next to `alembic.ini` in the repository root. Replace the placeholders with your own values.

```dotenv
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@127.0.0.1:5432/paidagogos
Groq_Token=YOUR_GROQ_API_KEY
# Optional
# TAVILY_API_KEY=YOUR_TAVILY_API_KEY
```

Use the exact spelling `Groq_Token`. Use a plain `postgresql://` URL because both SQLAlchemy and the LangGraph checkpoint pool read `DATABASE_URL`.

### 3. Start the backend

Run these commands from the repository root with the virtual environment active.

```bash
python -m alembic upgrade head
python -m uvicorn BACKEND.app:app --reload
```

Open the interactive API docs at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

### 4. Serve the frontend

In a second terminal, run this from the repository root.

```bash
python -m http.server 5500 --bind 127.0.0.1 --directory FRONTEND
```

Open the app at [http://127.0.0.1:5500](http://127.0.0.1:5500). The frontend’s API URL is set in [`FRONTEND/Js/Api/config.js`](FRONTEND/Js/Api/config.js). If you serve the frontend from a different origin, add that origin to the CORS list in [`BACKEND/app.py`](BACKEND/app.py).

### Rebuild the stylesheet after editing frontend styles

The compiled stylesheet is included for local setup. To rebuild it, run the following from `FRONTEND`.

```bash
npm ci
npx @tailwindcss/cli -i ./Css/input.css -o ./Css/output.css --watch
```

## Architecture

The browser uses HTML, Tailwind CSS, and vanilla JavaScript modules. FastAPI accepts requests and passes chat turns to LangGraph. PostgreSQL stores conversation metadata through SQLAlchemy and message history through LangGraph’s `PostgresSaver`. For document questions, LlamaIndex retrieves passages using the local `BAAI/bge-small-en-v1.5` embedding model, which downloads on first use if it is missing from the local cache.

| Path | Responsibility |
| --- | --- |
| [`FRONTEND/`](FRONTEND/) | Landing page, chat, history, and the account UI |
| [`BACKEND/App/Modules/Chat/`](BACKEND/App/Modules/Chat/) | Conversation endpoints, models, and persistence |
| [`BACKEND/App/Modules/AI/`](BACKEND/App/Modules/AI/) | LangGraph routing, tutoring prompts, and Tavily search |
| [`BACKEND/App/Modules/Documents/`](BACKEND/App/Modules/Documents/) | File upload, text extraction, and in-memory retrieval |
| [`DATABASE/migrations/`](DATABASE/migrations/) | Alembic migrations for the application database |

## API overview

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/conversations` | Create a conversation with an optional title |
| GET | `/conversations` | List saved conversations |
| GET | `/conversations/{conversation_id}/messages` | Retrieve messages and any saved web sources |
| POST | `/chat` | Send a message with an optional `document_id` or `web_search` flag |
| POST | `/documents/upload` | Upload a multipart `file` and receive a `document_id` |

## Project status

Paidagogos is a local-development prototype. The account page is a UI prototype and the API currently has no authentication or per-user access controls. Keep the app local until those controls are implemented.

Conversation history persists in PostgreSQL. Uploaded files are written to `uploads/`, while their search indexes live in server memory. After a backend restart or reload, upload the file again to ask more questions about it.

The project’s longer-term goal is to help learners build personalized study roadmaps and track their progress.
