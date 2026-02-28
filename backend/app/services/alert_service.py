import math
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app import models
from typing import List

# Constants
ALERT_RADIUS_KM = 3.0
HIGH_WIND_THRESHOLD_KPH = 10.0

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great circle distance between two points on the earth in km."""
    R = 6371  # Earth radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) * math.sin(dlat / 2) +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) * math.sin(dlon / 2))
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def get_user_alerts(user_id: int, lat: float, lon: float, crop: str, db: Session) -> List[dict]:
    """
    Finds recent disease reports within a 3km radius that can affect the user's crop.
    Current weather/wind logic is simplified but checks if the disease is compatible.
    """
    alerts = []
    
    # 1. Fetch recent FarmHistory reports (excluding the user's own reports)
    # In a production app, we would limit this by timeframe (e.g., last 30 days)
    recent_reports = db.query(models.FarmHistory).filter(
        models.FarmHistory.disease.isnot(None),
        models.FarmHistory.uid != user_id
    ).order_by(desc(models.FarmHistory.timestamp)).all()

    seen_diseases = set()

    for report in recent_reports:
        # Avoid duplicate alerts for the same disease
        if report.disease in seen_diseases:
            continue

        # 2. Check Distance (< 3km)
        distance = haversine_distance(lat, lon, report.lat, report.long)
        if distance > ALERT_RADIUS_KM:
            continue

        # 3. Check Crop Compatibility
        # See if the reported disease affects the user's active crop
        compatibility = db.query(models.StaticCondition).filter(
            models.StaticCondition.pest_disease == report.disease,
            models.StaticCondition.possible_crop == crop
        ).first()

        # If strict compatibility check is required via StaticCondition, or if it matches by name
        is_compatible = compatibility is not None or (report.crop and report.crop.lower() == crop.lower())

        if is_compatible:
            # 4. Determine Severity (Score based on distance & weather factors)
            score = 100 - (distance / ALERT_RADIUS_KM * 50) # Base 50-100 score depending on distance

            # Wind/Weather multiplier logic (if report has weather string like '34C, Sunny')
            severity = "High" if score >= 80 else "Moderate"
            color = "error" if severity == "High" else "warning"

            alerts.append({
                "id": str(report.id),
                "type": "disease_proximity",
                "title": f"{severity} Risk: {report.disease} Nearby",
                "message": f"A farmer {distance:.1f}km away reported a {report.disease} outbreak that affects {crop} crops. Please inspect your fields and take preventative action.",
                "severity": severity,
                "distance_km": round(distance, 1),
                "timestamp": report.timestamp.isoformat(),
                "color": color
            })
            seen_diseases.add(report.disease)

    return alerts
