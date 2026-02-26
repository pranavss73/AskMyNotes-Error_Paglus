from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from fastapi import UploadFile, File, Form
import os
from rag_service import RAGService

app = FastAPI(title="AskMyNotes Gemini Backend")

# Enable CORS for the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

rag_service = RAGService()

class Document(BaseModel):
    url: str
    file_name: str

class IngestRequest(BaseModel):
    subject_id: str
    documents: List[Document]

class ChatRequest(BaseModel):
    subject_id: str
    query: str
    difficulty: Optional[str] = "Medium"

class QuizRequest(BaseModel):
    subject_id: str
    difficulty: Optional[str] = "Medium"

@app.post("/api/ingest")
async def ingest_documents(request: IngestRequest):
    try:
        results = []
        for doc in request.documents:
            result = rag_service.ingest_pdf(doc.url, request.subject_id, doc.file_name)
            results.append(result)
        return {"status": "success", "results": results}
    except Exception as e:
        print(f"Error during ingestion: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/ingest_file")
async def ingest_file_direct(subject_id: str = Form(...), file: UploadFile = File(...)):
    try:
        content = await file.read()
        res = rag_service.ingest_pdf_bytes(content, subject_id, file.filename)
        return {"status": "success", "result": res}
    except Exception as e:
        print(f"Error during Direct Ingestion: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/chat")
async def generate_chat(request: ChatRequest):
    try:
        response = rag_service.generate_answer(request.query, request.subject_id, request.difficulty)
        return response
    except Exception as e:
        print(f"Error during chat generation: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/quiz")
async def generate_quiz(request: QuizRequest):
    try:
        response = rag_service.generate_quiz(request.subject_id, request.difficulty)
        if "error" in response:
             raise HTTPException(status_code=400, detail=response["error"])
        return response
    except HTTPException as e:
        raise e
    except Exception as e:
        print(f"Error during quiz generation: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
