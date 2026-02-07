import logging
from sentence_transformers import SentenceTransformer

logger = logging.getLogger(__name__)

class EmbeddingService:
    def __init__(self):
        self.model = None

    def embed_text(self, text: str):
        if self.model is None:
            try:
                logger.info("Loading SentenceTransformer model...")
                self.model = SentenceTransformer("all-MiniLM-L6-v2")
                logger.info("Model loaded successfully.")
            except Exception as e:
                logger.error(f"Failed to load SentenceTransformer model: {e}")
                raise RuntimeError(f"Unable to load embedding model due to network issues: {e}")
        return self.model.encode(text).tolist()
