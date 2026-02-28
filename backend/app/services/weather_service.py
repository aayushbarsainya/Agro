
import requests
from pydantic import BaseModel

API_KEY = "c6ca607f51004a14a7d65307261902"
BASE_URL = "http://api.weatherapi.com/v1/current.json"

class WeatherData(BaseModel):
    temperature: float
    humidity: float
    rain_chance: float  # Note: Current weather API might not give rain chance directly, usually in forecast. calculate based on condition or custom logic.
    condition: str
    location: str
    wind_kph: float
    wind_dir: str

def get_current_weather(lat: float, lon: float) -> WeatherData:
    try:
        url = f"{BASE_URL}?key={API_KEY}&q={lat},{lon}"
        response = requests.get(url)
        response.raise_for_status()
        data = response.json()

        current = data.get("current", {})
        location = data.get("location", {})

        # 'precip_mm' is precipitation amount, 'cloud' is cloud cover. 
        # API doesn't give "rain chance" in current weather, so we can approximate or use 0 for now if not available.
        # Or better, we can map condition code to a simple logic. 
        # For now, let's use cloud cover as a proxy for rain chance if actual rain is 0, or just returning 0.
        # Actually, let's just map it to something reasonable or keep it simple.
        
        condition_text = current.get("condition", {}).get("text", "Unknown")
        
        return WeatherData(
            temperature=current.get("temp_c", 0.0),
            humidity=current.get("humidity", 0.0),
            rain_chance=current.get("cloud", 0.0), # Using cloud cover as a proxy for now since 'chance of rain' is forecast data
            condition=condition_text,
            location=f"{location.get('name')}, {location.get('region')}",
            wind_kph=current.get("wind_kph", 0.0),
            wind_dir=current.get("wind_dir", "N")
        )
    except Exception as e:
        print(f"Error fetching weather: {e}")
        # Return fallback/mock data in case of error to prevent app crash
        return WeatherData(
            temperature=0.0,
            humidity=0.0,
            rain_chance=0.0,
            condition="Unavailable",
            location="Unknown",
            wind_kph=0.0,
            wind_dir="N"
        )
