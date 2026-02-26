import os
import requests
import fitz  # PyMuPDF
from dotenv import load_dotenv
import google.generativeai as genai
import json
from pydantic import BaseModel, Field
from typing import List

load_dotenv()

class RAGService:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY")
        if self.api_key:
            genai.configure(api_key=self.api_key)
        else:
            print("WARNING: GEMINI_API_KEY is not set correctly in .env!")
            
        # In-memory storage of the full text per subject_id
        self.memory = {}
        # Using a stable, widely available Gemini 1.5 model ID to avoid 404s
        self.model = genai.GenerativeModel('gemini-1.5-flash-8b')

    def ingest_pdf(self, url: str, subject_id: str, file_name: str):
        print(f"Ingesting PDF (URL): {file_name} for subject {subject_id}")
        response = requests.get(url)
        response.raise_for_status()
        return self.ingest_pdf_bytes(response.content, subject_id, file_name)

    def ingest_pdf_bytes(self, pdf_bytes: bytes, subject_id: str, file_name: str):
        print(f"Ingesting PDF (Bytes): {file_name} for subject {subject_id}")
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        
        full_text = []
        for page_num in range(len(doc)):
            page = doc[page_num]
            text = page.get_text("text").strip()
            if text:
                full_text.append(f"--- Page {page_num + 1} ---\n{text}")
                
        extracted_content = "\n\n".join(full_text)
        
        # Append or overwrite memory for this subject ID
        if subject_id in self.memory:
            self.memory[subject_id] += f"\n\n--- FILE: {file_name} ---\n\n" + extracted_content
        else:
            self.memory[subject_id] = f"--- FILE: {file_name} ---\n\n" + extracted_content
            
        char_count = len(self.memory[subject_id])
        print(f"Added complete document. Total context size for subject {subject_id}: {char_count} characters.")
        
        return {"file_name": file_name, "status": "success", "chars": len(extracted_content)}

    def generate_answer(self, query: str, subject_id: str, difficulty: str = "Medium"):
        print(f"Generating answer for: '{query}' (Diff: {difficulty})")
        
        if subject_id not in self.memory or not self.memory[subject_id].strip():
             return {
                "answer": "Not found in your notes for this Subject. Please upload source material first.",
                "citations": [],
                "snippet": "",
                "confidence": "Low"
             }

        context_str = self.memory[subject_id]
        
        prompt = f"""
You are an AI study assistant. Answer strictly using the context below.
1. Analyze the Question and identify keywords.
2. Search for those keywords ONLY within the provided Context material.
3. If the answer or relevant keywords are NOT found in the Context below, you MUST reply with exactly: "Not found in your notes for this Subject." Do not attempt to guess or use outside knowledge.

Difficulty requested: {difficulty}.

Context:
{context_str}

Question:
{query}

Respond ONLY with a valid JSON object matching this schema exactly. No markdown code blocks, no other text:
{{
  "answer": "The exact answer to the user's question, OR 'Not found in your notes for this Subject.' if not present.",
  "citations": ["file_name, Page X", "file_name, Page Y"],
  "snippet": "Exact quote summary from the context if found, else empty.",
  "confidence": "High" // or Medium or Low
}}
"""

        try:
            response = self.model.generate_content(prompt)
            # Remove any possible markdown block formatting from Gemini
            text = response.text.strip()
            if text.startswith("```json"):
                text = text.replace("```json", "", 1).strip()
            if text.endswith("```"):
                text = text[:-3].strip()
                
            parsed = json.loads(text)
            return parsed
        except Exception as e:
            print(f"LLM Error: {e}\nResponse text: {response.text if 'response' in locals() else 'None'}")
            return {
                "answer": f"Server Error generating response: {e}",
                "citations": [],
                "snippet": "",
                "confidence": "Low"
            }

    def generate_quiz(self, subject_id: str, difficulty: str = "Medium"):
        print(f"Generating Quiz for subject {subject_id} at {difficulty} difficulty")
        
        if subject_id not in self.memory or not self.memory[subject_id].strip():
             return {
                "error": "No documents found for this subject to generate a quiz from."
             }

        context_str = self.memory[subject_id]
        
        prompt = f"""
You are an expert professor creating an exam based purely on the provided syllabus/materials.
Generate a quiz with exactly 5 Multiple Choice Questions (with 4 options each) and 3 Short Answer Questions.
All questions must range in a "{difficulty}" difficulty tier.
DO NOT include questions outside the scope of the provided text.

Context Material:
{context_str}

Respond ONLY with a valid JSON object matching this schema exactly. No markdown code blocks, no other text:
{{
  "mcqs": [
    {{
      "question": "The multiple choice question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct_answer": "The exact string matching the correct option",
      "explanation": "Brief explanation of why this answer is correct, MUST include the exact source page number(s) (e.g. '... Found on Page 2')."
    }}
  ],
  "short_answers": [
    {{
      "question": "The short answer question",
      "sample_answer": "An example of a good correct answer based on the text"
    }}
  ]
}}
"""

        try:
            response = self.model.generate_content(prompt)
            text = response.text.strip()
            if text.startswith("```json"):
                text = text.replace("```json", "", 1).strip()
            if text.endswith("```"):
                text = text[:-3].strip()
                
            parsed = json.loads(text)
            return parsed
        except Exception as e:
            print(f"LLM Quiz Error: {e}\nResponse text: {response.text if 'response' in locals() else 'None'}")
            return {"error": f"Failed to generate quiz: {e}"}

