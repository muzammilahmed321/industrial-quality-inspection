from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.db.database import get_db
from backend.app.db.models import User, Inspection
from backend.app.api.v1.auth import get_current_user
from backend.app.services.recommendations import RECOMMENDATIONS

router = APIRouter(prefix="/api/v1/analytics", tags=["analytics"])
# get all inspections of the currently login user
def my_inspections(user, db):
    return db.query(Inspection).filter(Inspection.user_id == user.id).all()
# count how many defect in each inspection
def count_defects(items):
    counts = {}
    for name in RECOMMENDATIONS:
        counts[name] = 0
    for i in items:
        counts[i.defect] += 1
    return counts

#overview regarding defect review and averge confidence
@router.get("/overview")
def overview(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = my_inspections(user, db)
    total = len(items)
    needs_review = 0
    confidence_sum = 0
    for i in items:
        confidence_sum += i.confidence
        if i.confidence < 0.8:
            needs_review += 1
    counts = count_defects(items)
    return {
        "total": total,
        "needs_review": needs_review,
        "average_confidence": confidence_sum / total if total else 0,
        "most_common_defect": max(counts, key=counts.get) if total else None
    }

#defect distribution: defect name number of defects and percentage 
@router.get("/defect-distribution")
def distribution(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = my_inspections(user, db)
    counts = count_defects(items)
    result = []
    for name, number in counts.items():
        percent = round(100 * number / len(items), 1) if items else 0
        result.append({"defect": name, "count": number, "percent": percent})
    return result

#groups inspections by date
@router.get("/trends")
def trends(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    per_day = {}
    for i in my_inspections(user, db):
        day = str(i.created_at.date())
        per_day[day] = per_day.get(day, 0) + 1
    return [{"date": day, "count": per_day[day]} for day in sorted(per_day)]