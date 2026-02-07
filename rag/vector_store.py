from qdrant_client import QdrantClient
from qdrant_client.models import VectorParams, Distance, PointStruct
import uuid
import os

class VectorStore:
    def __init__(self, collection_name: str = "docs", vector_size: int = 384):
        self.collection_name = collection_name
        self.vector_size = vector_size

        # Use Qdrant Cloud if environment variables are set, otherwise in-memory
        qdrant_url = os.getenv("QDRANT_URL")
        qdrant_api_key = os.getenv("QDRANT_API_KEY")

        if qdrant_url and qdrant_api_key:
            self.client = QdrantClient(url=qdrant_url, api_key=qdrant_api_key)
        else:
            self.client = QdrantClient(":memory:")

        # Create collection if not exists
        if not self.client.collection_exists(collection_name):
            self.client.create_collection(
                collection_name=collection_name,
                vectors_config=VectorParams(
                    size=vector_size,
                    distance=Distance.COSINE
                )
            )

    def add(self, embedding, metadata: dict):
        point = PointStruct(
            id=str(uuid.uuid4()),
            vector=embedding,
            payload=metadata
        )

        self.client.upsert(
            collection_name=self.collection_name,
            points=[point]
        )

    def search(self, query_vector, limit: int = 3):
        results = self.client.query_points(
            collection_name=self.collection_name,
            query=query_vector,
            limit=limit
        )

        return results.points

    def clear(self):
        """Clear all points in the collection."""
        if self.client.collection_exists(self.collection_name):
            self.client.delete_collection(self.collection_name)
            # Recreate the collection
            self.client.create_collection(
                collection_name=self.collection_name,
                vectors_config=VectorParams(
                    size=self.vector_size,
                    distance=Distance.COSINE
                )
            )
