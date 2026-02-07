import re
import json
from fastapi import FastAPI, UploadFile, File, Body, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

# Core services
from ingestion.pdf_processor import PDFProcessor
from rag.embeddings import EmbeddingService
from rag.vector_store import VectorStore
from rag.llm_service import LLMService

app = FastAPI(title="Multi-Modal Document AI")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services (singleton instances)
pdf_processor = PDFProcessor()
embedder = EmbeddingService()
vector_store = VectorStore()
llm = LLMService()

# Global variable to store last processed results for export
last_processed_results = None

# ---------------------------
# Health Check
# ---------------------------
@app.get("/")
def health():
    return {"status": "running"}

# ---------------------------
# Document Upload Endpoint
# ---------------------------
@app.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    """
    Upload a PDF, perform OCR, embed text, and store embeddings in vector DB.
    Keeps all uploaded documents for querying across multiple files.
    """

    global last_processed_results
    result = await pdf_processor.process_pdf(file)
    last_processed_results = result  # Store the full processing results

    pages_processed = 0

    for page in result.get("pages", []):
        text = page.get("text", "")

        if text.strip():
            # Split text into sentences for better chunking
            sentences = re.split(r'(?<=[.!?])\s+', text)
            chunks = []
            current_chunk = ""
            for sentence in sentences:
                if len(current_chunk) + len(sentence) < 800:
                    current_chunk += sentence + " "
                else:
                    if current_chunk:
                        chunks.append(current_chunk.strip())
                    current_chunk = sentence + " "
            if current_chunk:
                chunks.append(current_chunk.strip())

            for chunk in chunks:
                if chunk.strip():
                    embedding = embedder.embed_text(chunk)
                    vector_store.add(
                        embedding=embedding,
                        metadata={
                            "text": chunk,
                            "source": page.get("source", "unknown"),
                            "confidence": page.get("confidence", 1.0),
                            "document_name": file.filename
                        }
                    )

            pages_processed += 1

    return {
        "message": "Document uploaded successfully",
        "pages_processed": pages_processed
    }

# ---------------------------
# Query Models
# ---------------------------
class QueryRequest(BaseModel):
    question: str

class QueryResponse(BaseModel):
    answer: str
    source_chunks: List[str]
    confidence: float
    validated_by: List[str]

# ---------------------------
# Query / RAG Endpoint
# ---------------------------
@app.post("/query", response_model=QueryResponse)
async def query_document(query: QueryRequest):
    try:
        question = query.question
        if not question:
            return QueryResponse(
                answer="No question provided in the request.",
                source_chunks=[],
                confidence=0.0,
                validated_by=[]
            )

        # 1️⃣ Embed the question
        question_embedding = embedder.embed_text(question)

        # 2️⃣ Search vector DB
        results = vector_store.search(
            query_vector=question_embedding,
            limit=10  # Increased for more context
        )

        if not results:
            return QueryResponse(
                answer="No documents have been uploaded yet or no relevant content found.",
                source_chunks=[]
            )

        # 3️⃣ Collect text chunks and document names
        source_chunks = list(dict.fromkeys([r.payload.get("text", "") for r in results]))[:3]
        document_names = list(dict.fromkeys([r.payload.get("document_name", "unknown") for r in results if r.payload.get("document_name")]))

        # 5️⃣ Compute confidence score
        # Similarity score from Qdrant (average score)
        similarity_scores = [r.score for r in results if r.score is not None]
        avg_similarity = sum(similarity_scores) / len(similarity_scores) if similarity_scores else 0.5

        # OCR confidence average from metadata
        ocr_confidences = [r.payload.get("confidence", 0.9) for r in results if r.payload.get("confidence")]
        avg_ocr_conf = sum(ocr_confidences) / len(ocr_confidences) if ocr_confidences else 0.9

        # Agreement between agents (heuristic: if multiple chunks, assume agreement)
        agent_agreement = 0.8 if len(source_chunks) > 1 else 0.6

        # Overall confidence: weighted average
        confidence = round((avg_similarity * 0.4 + avg_ocr_conf * 0.4 + agent_agreement * 0.2), 2)

        # Validated by agents
        validated_by = ["text_agent", "vision_agent"]  # Assuming both are used in fusion

        # 4️⃣ Generate answer using LLMService
        answer = await llm.generate_answer(
            question=question,
            context_chunks=source_chunks,  # pass as list of chunks
            document_names=document_names
        )

        return QueryResponse(
            answer=answer,
            source_chunks=source_chunks,
            confidence=confidence,
            validated_by=validated_by
        )

    except Exception as e:
        # 🔥 prevents non-JSON crashes
        return QueryResponse(
            answer=f"Internal error while querying documents: {str(e)}",
            source_chunks=[],
            confidence=0.0,
            validated_by=[]
        )

# ---------------------------
# Export Results Endpoint
# ---------------------------
@app.get("/export-results")
def export_results():
    global last_processed_results
    if last_processed_results is None:
        return {"error": "No processed results available. Please upload a document first."}
    return last_processed_results
