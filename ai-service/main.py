from dotenv import load_dotenv

load_dotenv()
import base64
import binascii
import os

import cv2
import numpy as np
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.security import APIKeyHeader
from insightface.app import FaceAnalysis
from pydantic import BaseModel, Field


app = FastAPI(title="AI Examination Service", version="1.2.0")

# Internal service authentication
api_key_header = APIKeyHeader(name="X-API-KEY")
API_KEY = os.getenv("AI_SERVICE_API_KEY", "default_secret_for_dev")

MAX_FRAME_BYTES = 5 * 1024 * 1024
MAX_FRAME_CHARS = 7 * 1024 * 1024
MAX_IMAGE_WIDTH = 640

FACE_MODEL_NAME = "buffalo_l"
FACE_MODEL_VERSION = "insightface-buffalo_l-v1"

# Configure after collecting validation data from genuine and impostor pairs.
FACE_MATCH_THRESHOLD = float(os.getenv("FACE_MATCH_THRESHOLD", "0.45"))

face_app = None

CASCADE_PATH = (
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)
face_cascade = cv2.CascadeClassifier(CASCADE_PATH)

if face_cascade.empty():
    raise RuntimeError(f"Unable to load face detection model: {CASCADE_PATH}")


@app.on_event("startup")
def load_face_model():
    global face_app

    try:
        face_app = FaceAnalysis(
            name=FACE_MODEL_NAME,
            providers=["CPUExecutionProvider"],
        )
        face_app.prepare(ctx_id=-1, det_size=(640, 640))
        print(f"Face recognition model loaded: {FACE_MODEL_NAME}")
    except Exception as exc:
        raise RuntimeError(
            f"Unable to initialize face recognition model: {exc}"
        ) from exc


def verify_api_key(api_key: str = Depends(api_key_header)):
    if not api_key or api_key != API_KEY:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Could not validate credentials",
        )
    return api_key


class QuestionRequest(BaseModel):
    topic: str
    difficulty: str


class ProctoringInferenceRequest(BaseModel):
    frameData: str = Field(min_length=1, max_length=MAX_FRAME_CHARS)
    modelVersion: str = Field(min_length=1, max_length=100)


class FaceFrameRequest(BaseModel):
    frameData: str = Field(min_length=1, max_length=MAX_FRAME_CHARS)


class FaceVerifyRequest(FaceFrameRequest):
    referenceEmbedding: list[float] = Field(
        min_length=512,
        max_length=512,
    )


def decode_frame(frame_data: str) -> np.ndarray:
    """Decode a base64 image or data URL into an OpenCV BGR image."""
    encoded = frame_data.strip()

    if encoded.startswith("data:"):
        header, separator, encoded = encoded.partition(",")
        if not separator or ";base64" not in header:
            raise HTTPException(
                status_code=400,
                detail="Frame must be a base64-encoded image",
            )

    if not encoded or len(encoded) > MAX_FRAME_CHARS:
        raise HTTPException(status_code=413, detail="Frame is too large")

    try:
        image_bytes = base64.b64decode(encoded, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(
            status_code=400,
            detail="Invalid base64 frame data",
        ) from None

    if not image_bytes:
        raise HTTPException(status_code=400, detail="Empty image frame")

    if len(image_bytes) > MAX_FRAME_BYTES:
        raise HTTPException(status_code=413, detail="Frame is too large")

    image_array = np.frombuffer(image_bytes, dtype=np.uint8)
    image = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

    if image is None or image.size == 0:
        raise HTTPException(
            status_code=400,
            detail="Frame is not a supported image",
        )

    height, width = image.shape[:2]

    if width < 2 or height < 2:
        raise HTTPException(
            status_code=400,
            detail="Frame dimensions are invalid",
        )

    if width > MAX_IMAGE_WIDTH:
        new_height = max(1, round(height * MAX_IMAGE_WIDTH / width))
        image = cv2.resize(
            image,
            (MAX_IMAGE_WIDTH, new_height),
            interpolation=cv2.INTER_AREA,
        )

    return image


def extract_face_embedding(image: np.ndarray) -> np.ndarray:
    """Extract one normalized face embedding."""
    if face_app is None:
        raise HTTPException(
            status_code=503,
            detail="Face recognition model is not initialized",
        )

    faces = face_app.get(image)

    if len(faces) == 0:
        raise HTTPException(
            status_code=422,
            detail="No face detected in the image",
        )

    if len(faces) > 1:
        raise HTTPException(
            status_code=422,
            detail="Multiple faces detected. Only one person is allowed.",
        )

    face = faces[0]

    if float(face.det_score) < 0.5:
        raise HTTPException(
            status_code=422,
            detail="Face detection confidence is too low",
        )

    embedding = np.asarray(face.embedding, dtype=np.float32)

    if embedding.shape != (512,) or not np.all(np.isfinite(embedding)):
        raise HTTPException(
            status_code=500,
            detail="Invalid face embedding generated",
        )

    norm = float(np.linalg.norm(embedding))

    if norm <= 0:
        raise HTTPException(
            status_code=422,
            detail="Unable to extract a valid face embedding",
        )

    return embedding / norm


def normalize_reference_embedding(values: list[float]) -> np.ndarray:
    embedding = np.asarray(values, dtype=np.float32)

    if embedding.shape != (512,) or not np.all(np.isfinite(embedding)):
        raise HTTPException(
            status_code=400,
            detail="Invalid reference face embedding",
        )

    norm = float(np.linalg.norm(embedding))

    if norm <= 0:
        raise HTTPException(
            status_code=400,
            detail="Invalid reference face embedding",
        )

    return embedding / norm


@app.post(
    "/v1/questions/generate",
    dependencies=[Depends(verify_api_key)],
)
def generate_question(req: QuestionRequest):
    return {
        "status": "not_implemented",
        "message": "AI generation logic not implemented yet.",
    }


@app.post(
    "/v1/proctoring/inference",
    dependencies=[Depends(verify_api_key)],
)
def proctoring_inference(req: ProctoringInferenceRequest):
    image = decode_frame(req.frameData)
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

    faces = face_cascade.detectMultiScale(
        gray,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(30, 30),
    )

    face_count = len(faces)

    if face_count == 0:
        detections = [
            {"type": "NO_FACE", "confidence": 0.8, "metadata": {}}
        ]
    elif face_count == 1:
        detections = [
            {"type": "FACE_DETECTED", "confidence": 0.8, "metadata": {}}
        ]
    else:
        detections = [
            {
                "type": "MULTIPLE_FACES",
                "confidence": 0.8,
                "metadata": {"faceCount": face_count},
            }
        ]

    return {
        "modelVersion": "opencv-haar-v1",
        "detections": detections,
    }


@app.post(
    "/v1/face/extract",
    dependencies=[Depends(verify_api_key)],
)
def extract_face(req: FaceFrameRequest):
    """Internal enrollment endpoint. Never expose directly to students."""
    image = decode_frame(req.frameData)
    embedding = extract_face_embedding(image)

    return {
        "embedding": embedding.tolist(),
        "modelVersion": FACE_MODEL_VERSION,
        "dimensions": 512,
    }


@app.post(
    "/v1/face/verify",
    dependencies=[Depends(verify_api_key)],
)
def verify_face(req: FaceVerifyRequest):
    """Compare a live face with the backend-supplied enrolled template."""
    image = decode_frame(req.frameData)
    live_embedding = extract_face_embedding(image)
    reference_embedding = normalize_reference_embedding(
        req.referenceEmbedding
    )

    similarity = float(np.dot(live_embedding, reference_embedding))
    similarity = max(-1.0, min(1.0, similarity))

    return {
        "verified": similarity >= FACE_MATCH_THRESHOLD,
        "similarity": round(similarity, 4),
        "threshold": FACE_MATCH_THRESHOLD,
        "modelVersion": FACE_MODEL_VERSION,
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "ai-service",
        "faceModelLoaded": face_app is not None,
    }
