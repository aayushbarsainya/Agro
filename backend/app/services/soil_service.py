import requests
from typing import Optional

def get_soil_type(lat: float, lon: float) -> Optional[str]:
    """
    Fetches soil texture properties from ISRIC SoilGrids API and determines the soil type.
    """
    url = "https://rest.isric.org/soilgrids/v2.0/properties/query"
    
    # 0.1 degree is roughly 11km. Try center, then N, S, E, W.
    offsets = [(0, 0), (0.1, 0), (-0.1, 0), (0, 0.1), (0, -0.1)]

    for lat_offset, lon_offset in offsets:
        params = {
            "lat": lat + lat_offset,
            "lon": lon + lon_offset,
            "property": ["sand", "silt", "clay"],
            "depth": "0-5cm",
            "value": "mean"
        }

        try:
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            data = response.json()

            properties = data.get("properties", {}).get("layers", [])
            texture = {}
            for layer in properties:
                name = layer.get("name")
                if name in ["sand", "silt", "clay"]:
                    depths = layer.get("depths", [])
                    if depths:
                        mean_val = depths[0].get("values", {}).get("mean")
                        if mean_val is not None:
                            texture[name] = mean_val / 10.0

            if texture.get("sand") is not None and texture.get("silt") is not None and texture.get("clay") is not None:
                sand = texture["sand"]
                silt = texture["silt"]
                clay = texture["clay"]
                break
        except Exception as e:
            print(f"Error fetching soil type at {lat + lat_offset}, {lon + lon_offset}: {e}")
            continue

    if 'sand' not in locals():
        return "Unknown"

    # Simple USDA Soil Texture Triangle estimation
    if clay >= 40:
        if sand >= 45: return "Sandy Clay"
        elif silt >= 40: return "Silty Clay"
        else: return "Clay"
    elif clay >= 27:
        if sand >= 45: return "Sandy Clay Loam"
        elif silt >= 50: return "Silty Clay Loam"
        else: return "Clay Loam"
    else:
        if silt >= 80: return "Silt"
        elif silt >= 50: return "Silt Loam"
        elif sand >= 85: return "Sand"
        elif sand >= 70: return "Loamy Sand"
        elif sand >= 50: return "Sandy Loam"
        else: return "Loam"
