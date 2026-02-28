
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.services.weather_service import get_current_weather, WeatherData
from app.services.soil_service import get_soil_type
from app.services.risk_engine import calculate_disease_risk, RiskAnalysis
from app.services.alert_service import get_user_alerts
from app.database import get_db
from app import models
from app import models
from fastapi import File, UploadFile, Form
from app.services.inference_service import run_diagnosis, engine
from app.services.cultivation_tips_service import generate_cultivation_tips

router = APIRouter()

class UserCreate(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    farm_area: float | None = None
    crop: str | None = None
    latd: float | None = None
    long: float | None = None
    soil_type: str | None = None
    weather: str | None = None

class UserUpdateCrops(BaseModel):
    crops: list[str]

@router.put("/users/{user_id}/crops")
def update_user_crops(user_id: int, update: UserUpdateCrops, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.uid == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Update crops (store as comma separated string)
    user.crop = ",".join(update.crops)
    db.commit()
    
    return {"status": "success", "crops": update.crops}

@router.post("/users")
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    if user.email:
        db_user_email = db.query(models.User).filter(models.User.email == user.email).first()
        if db_user_email:
            raise HTTPException(status_code=400, detail="Email already registered")
            
    if user.phone:
        db_user_phone = db.query(models.User).filter(models.User.phone == user.phone).first()
        if db_user_phone:
            raise HTTPException(status_code=400, detail="Phone already registered")
    
    # Fetch live weather based on location
    current_weather = None
    if user.latd and user.long:
        weather_data = get_current_weather(user.latd, user.long)
        current_weather = f"{weather_data.temperature}C, {weather_data.condition}"

    # Fetch soil type dynamically based on location
    user_soil_type = user.soil_type
    if user.latd and user.long and not user_soil_type:
        fetched_soil = get_soil_type(user.latd, user.long)
        if fetched_soil:
            user_soil_type = fetched_soil

    # Create User
    new_user = models.User(
        name=user.name,
        email=user.email,
        phone=user.phone,
        farm_area=user.farm_area,
        crop=user.crop,
        latd=user.latd,
        long=user.long,
        soil_type=user_soil_type,
        weather=current_weather
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    return {"status": "success", "uid": new_user.uid}

class UserUpdate(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    crop: str | None = None
    farm_area: float | None = None
    latd: float | None = None
    long: float | None = None
    soil_type: str | None = None
    weather: str | None = None

@router.put("/users/{user_id}")
def update_user(user_id: int, update: UserUpdate, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.uid == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if update.name is not None: user.name = update.name
    if update.email is not None: user.email = update.email
    if update.phone is not None: user.phone = update.phone
    if update.crop is not None: user.crop = update.crop
    if update.farm_area is not None: user.farm_area = update.farm_area
    if update.latd is not None: user.latd = update.latd
    if update.long is not None: user.long = update.long
    if update.soil_type is not None: user.soil_type = update.soil_type
    if update.weather is not None: user.weather = update.weather

    db.commit()
    db.refresh(user)
    return {"status": "success", "uid": user.uid, "crop": user.crop}

class RiskRequest(BaseModel):
    lat: float
    lon: float
    crop_type: str

from app.services.advisory_service import get_advisory

class AdvisoryRequest(BaseModel):
    disease_name: str
    lat: float
    lon: float

@router.get("/weather", response_model=WeatherData)
def read_weather(lat: float, lon: float):
    return get_current_weather(lat, lon)

@router.get("/soil")
def read_soil(lat: float, lon: float):
    soil_type = get_soil_type(lat, lon)
    return {"soil_type": soil_type or "Unknown"}

@router.get("/alerts/{user_id}", response_model=list)
def get_alerts(user_id: int, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.uid == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if not user.latd or not user.long or not user.crop:
        return []

    alerts = get_user_alerts(user_id, user.latd, user.long, user.crop, db)
    return alerts

@router.post("/risk", response_model=RiskAnalysis)
def check_risk(request: RiskRequest, db: Session = Depends(get_db)):
    weather = get_current_weather(request.lat, request.lon)
    risk = calculate_disease_risk(weather, request.crop_type, request.lat, request.lon, db)
    return risk

@router.post("/advisory", response_model=dict)
def get_advice(request: AdvisoryRequest):
    weather = get_current_weather(request.lat, request.lon)
    advice = get_advisory(request.disease_name, weather)
    return {"advice": advice}

class ModelLoadRequest(BaseModel):
    crop_type: str

@router.post("/model/load")
def preload_model(request: ModelLoadRequest):
    try:
        engine._load_models(request.crop_type.lower())
        return {"status": "success", "message": f"Model for {request.crop_type} downloaded and ready"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/diagnose", response_model=dict)
async def diagnose_crop(file: UploadFile = File(...), crop_type: str = Form("rice")):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File provided is not an image.")
    
    contents = await file.read()
    try:
        result = run_diagnosis(contents, crop_type.lower())
        return result
    except Exception as e:
        print(f"Error during diagnosis: {e}")
        raise HTTPException(status_code=500, detail=f"Inference failed: {str(e)}")

# ───────────────────────────────────────────────
# Cultivation Tips Endpoint
# ───────────────────────────────────────────────

class CultivationTipsRequest(BaseModel):
    crop: str
    temperature: float = 28.0
    humidity: float = 60.0
    soil_type: str = "Unknown"
    condition: str = "Clear"
    field_area: float = 1.0
    lat: float = 19.0
    lon: float = 75.0

@router.post("/cultivation-tips", response_model=list)
def get_cultivation_tips(request: CultivationTipsRequest):
    try:
        tips = generate_cultivation_tips(
            crop=request.crop,
            temperature=request.temperature,
            humidity=request.humidity,
            soil_type=request.soil_type,
            condition=request.condition,
            field_area=request.field_area,
            lat=request.lat,
            lon=request.lon
        )
        return tips
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))



# ───────────────────────────────────────────────
# Community Endpoints
# ───────────────────────────────────────────────

class CreatePostRequest(BaseModel):
    uid: int
    author_name: str
    content: str

class CreateCommentRequest(BaseModel):
    uid: int
    author_name: str
    content: str

@router.post("/community/posts", response_model=dict)
def create_post(request: CreatePostRequest, db: Session = Depends(get_db)):
    post = models.CommunityPost(
        uid=request.uid,
        author_name=request.author_name,
        content=request.content
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    return {"id": post.id, "message": "Post created successfully"}

@router.get("/community/posts", response_model=list)
def get_posts(uid: int = 0, db: Session = Depends(get_db)):
    posts = db.query(models.CommunityPost).order_by(models.CommunityPost.created_at.desc()).all()
    result = []
    for p in posts:
        liked_by_user = any(l.uid == uid for l in p.likes)
        result.append({
            "id": p.id,
            "uid": p.uid,
            "author_name": p.author_name,
            "content": p.content,
            "created_at": p.created_at.isoformat(),
            "likes_count": len(p.likes),
            "comments_count": len(p.comments),
            "liked_by_me": liked_by_user,
        })
    return result

@router.post("/community/posts/{post_id}/like", response_model=dict)
def toggle_like(post_id: int, uid: int, db: Session = Depends(get_db)):
    post = db.query(models.CommunityPost).filter(models.CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    existing = db.query(models.PostLike).filter(
        models.PostLike.post_id == post_id,
        models.PostLike.uid == uid
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
        return {"liked": False, "likes_count": len(post.likes) - 1}
    else:
        like = models.PostLike(post_id=post_id, uid=uid)
        db.add(like)
        db.commit()
        db.refresh(post)
        return {"liked": True, "likes_count": len(post.likes)}

@router.get("/community/posts/{post_id}/comments", response_model=list)
def get_comments(post_id: int, db: Session = Depends(get_db)):
    comments = db.query(models.PostComment)\
        .filter(models.PostComment.post_id == post_id)\
        .order_by(models.PostComment.created_at.asc())\
        .all()
    return [{
        "id": c.id,
        "uid": c.uid,
        "author_name": c.author_name,
        "content": c.content,
        "created_at": c.created_at.isoformat()
    } for c in comments]

@router.post("/community/posts/{post_id}/comments", response_model=dict)
def add_comment(post_id: int, request: CreateCommentRequest, db: Session = Depends(get_db)):
    post = db.query(models.CommunityPost).filter(models.CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    comment = models.PostComment(
        post_id=post_id,
        uid=request.uid,
        author_name=request.author_name,
        content=request.content
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return {"id": comment.id, "message": "Comment added"}

# ─── Sarvam AI ─────────────────────────────────────────────────────────────────
from app.services.sarvam_service import chat_with_sarvam, speech_to_text, text_to_speech

class SarvamChatRequest(BaseModel):
    message: str
    language: str = "en"          # app-level lang code e.g. "mr"
    history: list = []            # [{"role": "user"|"assistant", "content": str}]
    # Farmer context
    crop: str | None = None
    farm_area: float | None = None
    soil_type: str | None = None
    temperature: float | None = None
    humidity: float | None = None
    weather_condition: str | None = None
    location: str | None = None
    risk_level: str | None = None
    risk_score: float | None = None
    recent_disease: str | None = None

class SarvamSTTRequest(BaseModel):
    audio_base64: str             # base64-encoded WAV
    language: str = "en"

class SarvamTTSRequest(BaseModel):
    text: str
    language: str = "en"

@router.post("/sarvam/chat")
def sarvam_chat(request: SarvamChatRequest):
    try:
        context = {
            "crop": request.crop,
            "farm_area": request.farm_area,
            "soil_type": request.soil_type,
            "temperature": request.temperature,
            "humidity": request.humidity,
            "weather_condition": request.weather_condition,
            "location": request.location,
            "risk_level": request.risk_level,
            "risk_score": request.risk_score,
            "recent_disease": request.recent_disease,
        }
        reply = chat_with_sarvam(request.message, context, request.language, request.history)
        return {"reply": reply}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/sarvam/stt")
def sarvam_stt(request: SarvamSTTRequest):
    try:
        text = speech_to_text(request.audio_base64, request.language)
        return {"transcript": text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/sarvam/tts")
def sarvam_tts(request: SarvamTTSRequest):
    try:
        audio_b64 = text_to_speech(request.text, request.language)
        return {"audio_base64": audio_b64}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/sarvam/stt-upload")
async def sarvam_stt_upload(file: UploadFile = File(...), language: str = Form(default="en")):
    """Accept multipart audio upload from mobile and send to Sarvam STT."""
    try:
        import base64
        audio_bytes = await file.read()
        audio_b64 = base64.b64encode(audio_bytes).decode("utf-8")
        return {"transcript": text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ───────────────────────────────────────────────
# History Tracking Endpoints
# ───────────────────────────────────────────────

class HistoryRecordRequest(BaseModel):
    uid: int
    crop: str
    disease: str
    lat: float
    lon: float
    weather: str
    season: str
    soil_type: str
    area: float

@router.post("/history/record")
def record_history(request: HistoryRecordRequest, db: Session = Depends(get_db)):
    print(f"[HISTORY] Received record request: uid={request.uid}, crop={request.crop}, disease={request.disease}")
    try:
        # Add to farm_history
        farm_hist = models.FarmHistory(
            uid=request.uid,
            crop=request.crop,
            disease=request.disease,
            lat=request.lat,
            long=request.lon,
            weather=request.weather,
            season=request.season,
            soil_type=request.soil_type,
            area=request.area
        )
        db.add(farm_hist)
        print(f"[HISTORY] farm_history entry added")
        
        # Add to risk_history
        risk_hist = models.RiskHistory(
            uid=request.uid,
            disease=request.disease,
            crop=request.crop,
            soil_type=request.soil_type,
            area=request.area
        )
        db.add(risk_hist)
        print(f"[HISTORY] risk_history entry added")
        
        db.commit()
        print(f"[HISTORY] Committed successfully!")
        return {"status": "success", "message": "History recorded in both tables"}
    except Exception as e:
        db.rollback()
        print(f"[HISTORY] ERROR: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
