from io import BytesIO
import jwt
from fastapi import APIRouter, Depends, Response, HTTPException
from sqlalchemy.orm import Session
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image, Table
from backend.app.db.database import get_db
from backend.app.db.models import User, Inspection
from backend.app.api.v1.auth import get_current_user
from backend.app.api.v1.inspections import get_own
from backend.app.services.recommendations import RECOMMENDATIONS, NOTE
from backend.app.core.security import create_download_token, read_download_token
router = APIRouter(prefix="/api/v1/reports", tags=["reports"])
def make_pdf(i):
    tips = RECOMMENDATIONS[i.defect]
    styles = getSampleStyleSheet()
    page = []  # the list of things on the page, from top to bottom
    # title and details
    page.append(Paragraph("Inspection Report", styles["Title"]))
    page.append(Paragraph("Date: " + i.created_at.strftime("%Y-%m-%d %H:%M") + " UTC", styles["Normal"]))
    page.append(Paragraph("Defect: " + i.defect, styles["Normal"]))
    page.append(Paragraph("Confidence: " + str(round(i.confidence * 100, 1)) + "%", styles["Normal"]))
    page.append(Paragraph("Model version: " + i.model_version, styles["Normal"]))
    page.append(Spacer(1, 0.5 * cm))
    # the two pictures side by side
    original = Image(i.image_path, width=7 * cm, height=7 * cm, kind="proportional")
    heatmap = Image("storage" + i.gradcam_url, width=7 * cm, height=7 * cm, kind="proportional")
    page.append(Table([[original, heatmap], ["Original image", "Grad-CAM overlay"]]))
    page.append(Spacer(1, 0.5 * cm))
    # warning if the model was unsure
    if i.confidence < 0.8:
        page.append(Paragraph("Low confidence: please inspect manually.", styles["Heading3"]))
    # causes and actions
    page.append(Paragraph("Likely causes", styles["Heading2"]))
    page.append(Paragraph(tips["causes"], styles["Normal"]))
    page.append(Paragraph("Suggested actions", styles["Heading2"]))
    for action in tips["actions"]:
        page.append(Paragraph("- " + action, styles["Normal"]))
    page.append(Spacer(1, 0.5 * cm))
    page.append(Paragraph(NOTE + " This is a research demonstration, not a certified inspection system.", styles["Italic"]))
    # build the PDF in memory and send it
    buffer = BytesIO()
    SimpleDocTemplate(buffer, pagesize=A4).build(page)
    headers = {"Content-Disposition": "attachment; filename=report.pdf"}
    return Response(buffer.getvalue(), media_type="application/pdf", headers=headers)
@router.get("/{inspection_id}/pdf")
def report(inspection_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return make_pdf(get_own(inspection_id, user, db))
@router.post("/{inspection_id}/link")
def make_link(inspection_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    get_own(inspection_id, user, db)  # 404 if it isn't yours
    token = create_download_token(user.id, inspection_id)
    return {"url": "/api/v1/reports/" + inspection_id + "/download?token=" + token}
@router.get("/{inspection_id}/download")
def download(inspection_id: str, token: str, db: Session = Depends(get_db)):
    try:
        data = read_download_token(token)
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired link")
    if data["inspection"] != inspection_id:
        raise HTTPException(401, "Invalid link")
    i = db.get(Inspection, inspection_id)
    if not i or i.user_id != data["sub"]:
        raise HTTPException(404, "Inspection not found")
    return make_pdf(i)