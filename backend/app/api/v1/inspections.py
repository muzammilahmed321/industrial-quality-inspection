
import os
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from backend.app.db.database import get_db
from backend.app.db.models import User, Inspection
from backend.app.api.v1.auth import get_current_user
from backend.app.services.recommendations import RECOMMENDATIONS, NOTE


router = APIRouter(
    prefix="/api/v1/inspections",
    tags=["inspections"]
)


# Storage directory
STORAGE_DIR = Path("storage").resolve()


# Get an inspection belonging to the logged-in user
def get_own(inspection_id, user, db):
    item = db.get(Inspection, inspection_id)

    if not item or item.user_id != user.id:
        raise HTTPException(
            status_code=404,
            detail="Inspection not found"
        )

    return item


# Validate file path to ensure it belongs to storage
def safe_storage_path(path):
    if not path:
        return None

    resolved_path = Path(path).resolve()

    if not resolved_path.is_relative_to(STORAGE_DIR):
        raise HTTPException(
            status_code=400,
            detail="Invalid file path"
        )

    return resolved_path


# Get all inspections of logged-in user
@router.get("")
def list_inspections(
    defect: str | None = None,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    query = db.query(Inspection).filter(
        Inspection.user_id == user.id
    )

    if defect:
        query = query.filter(
            Inspection.defect == defect
        )

    total = query.count()

    items = (
        query
        .order_by(Inspection.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    return {
        "total": total,
        "items": [
            {
                "id": i.id,
                "defect": i.defect,
                "confidence": i.confidence,
                "gradcam_url": i.gradcam_url,
                "created_at": i.created_at
            }
            for i in items
        ]
    }


# Get a single inspection with complete details
@router.get("/{inspection_id}")
def get_inspection(
    inspection_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    i = get_own(inspection_id, user, db)

    return {
        "id": i.id,
        "defect": i.defect,
        "confidence": i.confidence,
        "probabilities": i.probabilities,
        "gradcam_url": i.gradcam_url,
        "model_version": i.model_version,
        "inference_time_ms": i.inference_time_ms,
        "status": i.status,
        "created_at": i.created_at,
        "recommendation": RECOMMENDATIONS.get(
            i.defect,
            "No recommendation available"
        ),
        "recommendation_note": NOTE
    }


# Delete an inspection and its associated images
@router.delete("/{inspection_id}")
def delete_inspection(
    inspection_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    i = get_own(inspection_id, user, db)

    paths = [
        safe_storage_path(i.image_path)
    ]

    if i.gradcam_url:
        paths.append(
            safe_storage_path(
                STORAGE_DIR / i.gradcam_url.lstrip("/")
            )
        )

    try:
        for path in paths:
            if path and path.is_file():
                path.unlink()

        db.delete(i)
        db.commit()

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to delete inspection"
        )

    return {
        "message": "Inspection deleted successfully"
    }


# Get original inspection image
@router.get("/{inspection_id}/image")
def original_image(
    inspection_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    i = get_own(inspection_id, user, db)

    image_path = safe_storage_path(i.image_path)

    if not image_path or not image_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Image file is missing"
        )

    return FileResponse(
        path=str(image_path),
        media_type="image/jpeg"
    )
