import asyncio
import logging
from langchain_ollama import ChatOllama
import os

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class LLMService:
    def __init__(self):
        self.llm = ChatOllama(
            model="llama3.2:1b",
            temperature=0
        )

    async def generate_answer(self, question: str, context_chunks: list[str], document_names: list[str] = None) -> str:
        start_time = asyncio.get_event_loop().time()
        logger.info(f"Starting LLM generation for question: {question[:50]}...")

        # Join context chunks into a single string, use full chunks for better accuracy
        context = "\n\n".join(context_chunks)
        logger.info(f"Context length: {len(context)} characters, {len(context_chunks)} chunks")

        # Include document names if available
        doc_info = ""
        if document_names:
            doc_info = f"Uploaded Document Names: {', '.join(document_names)}\n\n"

        # Check if the question is about the title
        is_title_question = "title" in question.lower()

        if is_title_question:
            # Specialized prompt for title questions
            prompt = f"""
You are an AI assistant tasked with extracting the title of the document from the provided content.
Look for headings, institution names, or prominent text that appears to be the document's title.
If no clear title is found, say "Not found in document".

{doc_info}Document Content:
{context}

Question:
{question}

Extracted Title:
"""
        else:
            # Standard prompt for other questions
            prompt = f"""
You are an AI assistant answering questions ONLY using the given document content and metadata.
If the answer is not present, say "Not found in document".

{doc_info}Document Content:
{context}

Question:
{question}

Answer:
"""

        try:
            logger.info("Calling LLM...")
            response = await asyncio.to_thread(
                lambda: self.llm.invoke(prompt)
            )
            end_time = asyncio.get_event_loop().time()
            logger.info(f"LLM response generated in {end_time - start_time:.2f} seconds")
            return response.content
        except Exception as e:
            end_time = asyncio.get_event_loop().time()
            logger.error(f"LLM error after {end_time - start_time:.2f} seconds: {str(e)}")
            return f"Error generating answer: {str(e)}"
