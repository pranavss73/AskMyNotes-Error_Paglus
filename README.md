# AskMyNotes Gemini (STC2)

AskMyNotes Gemini is a modern, gaming-themed AI study assistant. It uses Retrieval-Augmented Generation (RAG) to help students learn more effectively from their own notes and syllabi.

## 🚀 Features

- 🎮 **Gaming HUD Aesthetic**: Cool, responsive UI with a dedicated "Study Mode" toggle.
- 🤖 **RAG-Powered Chat**: Ask questions directly to your notes and get cited answers.
- 📝 **Auto-Quiz**: Generate custom tests (MCQs & Short Answer) from your uploaded PDFs.
- 🎙️ **AI Voice Chat**: Interactive voice conversations for a more natural learning experience.
- 📂 **Subject Organization**: Manage multiple subjects in a clean, grid-based dashboard.

## 🛠️ Tech Stack

- **Frontend**: React, Vite, Tailwind CSS, Framer Motion, Firebase.
- **Backend**: FastAPI, Python, Google Gemini API, PyMuPDF.
- **Voice**: ElevenLabs (11.ai).

## 📋 Prerequisites

- Node.js (v18+)
- Python (3.9+)
- Firebase Account
- Google AI (Gemini) API Key
- ElevenLabs API Key

## ⚙️ Setup Instructions

### Backend
1. Navigate to the `backend` directory.
2. Create a `.env` file from `.env.example`.
3. Fill in your `GEMINI_API_KEY`.
4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
5. Run the server:
   ```bash
   python main.py
   ```

### Frontend
1. Navigate to the root directory.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure your Firebase settings in `src/lib/firebase.js`.
4. Run the development server:
   ```bash
   npm run dev
   ```

## 📂 Project Structure

- `/src`: React frontend components and logic.
- `/backend`: FastAPI server and RAG logic.
- `/public`: Static assets.
- `architecture.txt`: Detailed technical breakdown.
- `features_flow.txt`: User-facing features and system flows.
