import jwt
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from backend.app.db.database import get_db
from backend.app.db.models import User
from backend.app.core.security import hash_password, verify_password, create_token, read_token
router = APIRouter(prefix="/api/v1/auth", tags=["auth"])
oauth2 = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")
class Register_IN(BaseModel):
    full_name: str
    email: EmailStr
    password: str = Field(min_length=8)
@router.post("/register")
def register(data: Register_IN, db: Session = Depends(get_db)):
    email = data.email.lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(400, "email already exist")
    user = User(full_name=data.full_name, email=email, password_hash=hash_password(data.password))
    db.add(user)
    db.commit()
    return {"id": user.id, "email": user.email, "role": user.role}
@router.post("/login")
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form.username.lower()).first()
    if not user or not verify_password(form.password, user.password_hash):
        raise HTTPException(401, "Wrong email or password")
    return {"access_token": create_token(user.id), "token_type": "bearer"}
def get_current_user(token: str = Depends(oauth2), db: Session = Depends(get_db)):
    try:
        user_id = read_token(token)
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired token")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(401, "User not found")
    return user
@router.get("/me")
def me(user: User = Depends(get_current_user)):
    return {"id": user.id, "full_name": user.full_name, "email": user.email, "role": user.role}