
from functools import lru_cache

from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity


MODEL_NAME = "all-MiniLM-L6-v2"


@lru_cache(maxsize=1)
def load_embedding_model():
    return SentenceTransformer(MODEL_NAME)


def calculate_similarity(
    resume_text: str,
    job_description: str
) -> float:

    if not resume_text or not resume_text.strip():
        raise ValueError("Resume text must not be empty.")

    if not job_description or not job_description.strip():
        raise ValueError("Job description must not be empty.")

    model = load_embedding_model()

    embeddings = model.encode(
        [
            resume_text,
            job_description
        ],
        normalize_embeddings=True
    )

    similarity = cosine_similarity(
        [embeddings[0]],
        [embeddings[1]]
    )[0][0]

    return round(float(similarity) * 100, 2)
