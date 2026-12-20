from fastapi import FastAPI, UploadFile, HTTPException, Depends
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from backend.app.services.predictor import predict_image
from backend.app.services.recommendations import RECOMMENDATIONS, NOTE
from backend.app.db.database import Base, engine
from backend.app.db import models
from backend.app.api.v1.analytics import router as analytics_router
from backend.app.api.v1.reports import router as reports_router
import time
import uuid
from sqlalchemy.orm import Session
from backend.app.db.database import Base, engine, get_db
from backend.app.db.models import User, Inspection
from backend.app.api.v1.inspections import router as inspections_router
from backend.app.db.models import User
from backend.app.api.v1.auth import router as auth_router, get_current_user
app = FastAPI(title="Quality Inspection Project")
app.include_router(inspections_router)
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"], allow_methods=["*"], allow_headers=["*"])
Base.metadata.create_all(engine)
app.include_router(auth_router)
app.include_router(analytics_router)
app.include_router(reports_router)
app.mount("/gradcam", StaticFiles(directory="storage/gradcam"), name="gradcam")
@app.get("/")
def home():
    return {"message": "API is running"}
@app.post("/predict")
def predict(file: UploadFile, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if file.content_type not in ["image/jpeg", "image/png"]:
        raise HTTPException(400, "Only JPEG and PNG files are allowed")
    try:
        original = Image.open(file.file).convert("RGB")
    except Exception:
        raise HTTPException(400, "The image is damaged or invalid")
    start = time.time()
    try:
        result = predict_image(original.resize((224, 224)))
    except Exception as error:
        print(error)
        raise HTTPException(500, "Prediction failed")
    milliseconds = int((time.time() - start) * 1000)
    # save the original image and the database record
    upload_name = uuid.uuid4().hex + ".png"
    try:
        original.save("storage/uploads/" + upload_name)
        inspection = Inspection(user_id=user.id, image_path="storage/uploads/" + upload_name, gradcam_url=result["gradcam_url"], defect=result["defect"], confidence=result["confidence"], probabilities=result["probabilities"], model_version="efficientnet_b0_v1", inference_time_ms=milliseconds)
        db.add(inspection)
        db.commit()
    except Exception as error:
        db.rollback()
        print(error)
        raise HTTPException(500, "Could not save the inspection")
    result["id"] = inspection.id
    result["inference_time_ms"] = milliseconds
    result["recommendation"] = RECOMMENDATIONS[result["defect"]]
    result["recommendation_note"] = NOTE
    if result["confidence"] < 0.8:
        result["warning"] = "Low confidence: please inspect manually"
    return result