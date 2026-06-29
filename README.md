<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&height=220&text=AI%20Meeting%20Summariser&fontAlign=50&fontAlignY=38&fontSize=42&color=timeGradient&customColorList=6,8,12,14,20&fontColor=ffffff&animation=fadeIn" width="100%" />
</p>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=22&pause=900&color=9333EA&center=true&vCenter=true&width=600&lines=AI+Meeting+Summariser;Whisper+STT+%7C+Claude+AI+Analysis;Decisions+%C2%B7+Action+Items+%C2%B7+Questions;FastAPI+%7C+React+%7C+OpenAI+Whisper" alt="Typing SVG" />
</p>

<p align="center">
  <img alt="Python" src="https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white" />
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-0.100%2B-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img alt="Anthropic" src="https://img.shields.io/badge/Anthropic-Claude_3.5-9333EA?style=for-the-badge&logo=anthropic&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge" />
</p>

---

## Overview

**AI Meeting Summariser** transforms raw audio recordings or pasted transcripts into rich, structured meeting intelligence — in seconds. Upload an audio file and the pipeline runs OpenAI Whisper for speech-to-text, then passes the transcript to Claude 3.5 Sonnet for deep analysis. Results are returned in a clean dark-purple UI with a paragraph summary, decisions, action items (with owners and due dates), open questions, meeting type, sentiment, key topics, and estimated attendee count.

---

## Output Fields

| Field | Type | Description |
|---|---|---|
| `one_paragraph_summary` | string | Concise prose overview of the meeting |
| `decisions` | string[] | Concrete choices made during the meeting |
| `action_items` | object[] | `{owner, task, due_date}` for each assigned task |
| `open_questions` | string[] | Unresolved questions needing follow-up |
| `attendee_count_estimate` | int | Best-guess headcount from context |
| `meeting_type` | enum | `standup` · `planning` · `retrospective` · `general` |
| `key_topics` | string[] | Up to 8 short topic labels |
| `sentiment` | enum | `positive` · `neutral` · `tense` |

---

## Supported Audio Formats

| Format | Extension |
|---|---|
| MP3 | `.mp3` |
| WAV | `.wav` |
| M4A / AAC | `.m4a` |
| OGG Vorbis | `.ogg` |
| FLAC | `.flac` |
| WebM | `.webm` |
| MP4 (audio track) | `.mp4` |

---

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- An [Anthropic API key](https://console.anthropic.com/)
- `ffmpeg` installed (required by Whisper)

### 1 — Clone

```bash
git clone https://github.com/isamkhan1809/ai-meeting-summariser.git
cd ai-meeting-summariser
```

### 2 — Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt

export ANTHROPIC_API_KEY="sk-ant-..."   # Windows: set ANTHROPIC_API_KEY=...
uvicorn main:app --reload --port 8000
```

Backend available at `http://localhost:8000`  
Interactive docs at `http://localhost:8000/docs`

### 3 — Frontend

```bash
cd frontend
npm install
npm run dev
```

App available at `http://localhost:5173`

### 4 — Use It

| Mode | Steps |
|---|---|
| **Audio Upload** | Drop an audio file → click **Transcribe Audio** → click **Summarise** |
| **Paste Transcript** | Paste text into the textarea → click **Summarise** |

Results appear with a full breakdown. Use **Export JSON** to download the raw summary object.

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Health check |
| `POST` | `/transcribe` | Multipart audio → transcript text |
| `POST` | `/summarise` | `{transcript}` → structured summary |
| `POST` | `/upload-transcript` | `{transcript}` → structured summary (alias) |

---

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&section=footer&height=120&color=timeGradient&customColorList=6,8,12,14,20" width="100%" />
</p>
