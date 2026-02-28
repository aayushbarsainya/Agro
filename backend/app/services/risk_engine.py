
from pydantic import BaseModel
from typing import List
from .weather_service import WeatherData

from sqlalchemy.orm import Session
from app import models
import math

class RiskAnalysis(BaseModel):
    risk_level: str
    risk_score: float
    factors: List[str]
    nearby_outbreaks: List[dict] = []

def haversine_distance(lat1, lon1, lat2, lon2):
    R = 6371  # Earth radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) * math.sin(dlat / 2) +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) * math.sin(dlon / 2))
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def calculate_disease_risk(weather: WeatherData, crop_type: str, lat: float, lon: float, db: Session) -> RiskAnalysis:
    score = 0
    factors = []
    nearby_outbreaks = []

    # 1. Weather Factors (Existing logic)
    if weather.humidity > 80:
        score += 30
        factors.append("High Humidity")
    elif weather.humidity > 60:
        score += 15
        factors.append("Moderate Humidity")

    if 20 <= weather.temperature <= 30:
        score += 20
        factors.append("Optimal Fungal Temp")
    
    if weather.rain_chance > 50:
        score += 15
        factors.append("High Rain Chance")

    # 2. Proximity & Compatibility Risk
    # Fetch all farm history (which acts as pest reports)
    reports = db.query(models.FarmHistory).filter(models.FarmHistory.disease.isnot(None)).all()
    
    for report in reports:
        # Check if the pest affects the user's crop
        # We need to check compatibility table
        compatibility = db.query(models.StaticCondition).filter(
            models.StaticCondition.pest_disease == report.disease,
            models.StaticCondition.possible_crop == crop_type
        ).first()

        # If strict compatibility check is required, uncomment below. 
        # For demo, if report.crop matches user crop, that's also a strong signal.
        is_compatible = compatibility is not None or (report.crop and report.crop.lower() == crop_type.lower())

        if is_compatible:
            distance = haversine_distance(lat, lon, report.lat, report.long)
            if distance < 50: # Only consider outbreaks within 50km
                # Risk score increases as distance decreases
                # Formula: (1 / (distance + 1)) * 100 * wind_factor
                
                # Wind factor: if wind is blowing towards user from outbreak? 
                # Calculating wind direction impact is complex without vector math. 
                # For now, if wind speed is high (>10kph), we increase risk generally.
                wind_factor = 1.0
                if weather.wind_kph > 10:
                    wind_factor = 1.2
                    if "High Wind" not in factors:
                        factors.append(f"High Wind ({weather.wind_kph} kph)")

                proximity_risk = (50 - distance) * wind_factor # Simple linear decay
                score += proximity_risk
                
                factors.append(f"Nearby Outbreak: {report.disease} ({round(distance, 1)}km)")
                nearby_outbreaks.append({
                    "pest_name": report.disease,
                    "distance_km": round(distance, 1),
                    "lat": report.lat,
                    "lon": report.long
                })

    # Determine level
    level = "Low"
    if score >= 80:
        level = "High"
    elif score >= 50:
        level = "Moderate"

    return RiskAnalysis(
        risk_level=level,
        risk_score=min(score / 100.0, 1.0), # Normalize and cap at 1.0
        factors=factors,
        nearby_outbreaks=nearby_outbreaks
    )
