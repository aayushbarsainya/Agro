from fastapi import FastAPI
from app.services.risk_engine import calculate_disease_risk
from app import models, database
from app.api import endpoints

# Create tables
try:
    models.Base.metadata.create_all(bind=database.engine)
except Exception as e:
    print(f"Warning: Could not connect to database on startup. Error: {e}")

app = FastAPI(title="AgroGuard API")

app.include_router(endpoints.router, prefix="/api")

@app.get("/")
def read_root():
    return {"status": "ok", "message": "AgroGuard Backend is running"}
