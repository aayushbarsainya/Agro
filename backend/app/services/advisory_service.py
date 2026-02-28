
from .weather_service import WeatherData

def get_advisory(disease_name: str, weather: WeatherData) -> str:
    """
    Generates advice based on disease and current weather conditions.
    """
    advice = []

    # Disease specific advice
    if disease_name == "Leaf Rust":
        advice.append("Apply fungicides immediately.")
        if weather.humidity > 80:
             advice.append("High humidity worsens rust. Avoid overhead irrigation.")
    elif disease_name == "Powdery Mildew":
        advice.append("Ensure good air circulation.")
        if weather.temperature < 25:
             advice.append("Cool temperatures favor mildew. Prune infected leaves.")
    elif disease_name == "Healthy Crop":
         advice.append("Great job! Continue monitoring.")
    else:
        advice.append("Consult a local agronomist.")

    return " ".join(advice)
