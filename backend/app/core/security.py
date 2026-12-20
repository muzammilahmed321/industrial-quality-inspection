import jwt
from datetime import datetime, timedelta, timezone
from pwdlib import PasswordHash
from backend.app.core.config import settings
hasher = PasswordHash.recommended()  
def hash_password(password):
    return hasher.hash(password)
def verify_password(password, password_hash):
    return hasher.verify(password, password_hash)
def create_token(user_id):
    expires = datetime.now(timezone.utc) + timedelta(minutes=settings.TOKEN_MINUTES)
    return jwt.encode({"sub": user_id, "exp": expires}, settings.SECRET_KEY, algorithm="HS256")
def read_token(token):
    data = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
    if "purpose" in data:
        raise jwt.InvalidTokenError("not a login token")
    return data["sub"]

def create_download_token(user_id, inspection_id):
    expires = datetime.now(timezone.utc) + timedelta(seconds=60)
    data = {"sub": user_id, "inspection": inspection_id, "purpose": "pdf", "exp": expires}
    return jwt.encode(data, settings.SECRET_KEY, algorithm="HS256")
def read_download_token(token):
    data = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
    if data.get("purpose") != "pdf":
        raise jwt.InvalidTokenError("wrong token type")
    return data