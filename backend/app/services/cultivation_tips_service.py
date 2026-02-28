"""
Rule-based Cultivation Tips Engine
Focus: Maharashtra crop patterns for Rice, Wheat, Sugarcane

Tips are generated based on:
- crop: rice | wheat | sugarcane
- temperature (°C)
- humidity (%)
- soil_type: Black Cotton | Red | Alluvial | Laterite | Sandy
- field_area (hectares)
- lat, lon (used to roughly determine region of Maharashtra)
- condition: current weather condition text
"""

from typing import Optional

# ── Maharashtra region classification ──────────────────────────────
def get_mh_region(lat: float, lon: float) -> str:
    """Rough classification of Maharashtra regions by coordinates"""
    if lat > 20.5 and lon < 74.5:
        return "nashik_valley"       # Nashik, Dhule – grape, onion, wheat
    elif lat > 19.5 and lat < 20.5 and lon > 76.0:
        return "marathwada"          # Aurangabad, Latur – cotton, sorghum, sugar
    elif lat < 18.5 and lon > 73.5 and lon < 75.0:
        return "western_ghats_foothills"  # Pune, Satara – sugarcane, rice
    elif lat > 20.0 and lon > 78.5:
        return "vidarbha"            # Nagpur, Amravati – cotton, orange, soybean
    elif lat > 16.0 and lat < 18.5 and lon > 74.0:
        return "solapur_belt"        # Solapur – jowar, cotton
    else:
        return "coastal_konkan"      # Konkan – rice, coconut, cashew


# ── Season detection ───────────────────────────────────────────────
def get_season(temp: float, humidity: float) -> str:
    """Determine approximate season from weather cues"""
    if humidity > 75 and temp > 27:
        return "kharif"   # Monsoon (June–Oct) → Rice, Sorghum, Cotton
    elif temp < 22 and humidity < 55:
        return "rabi"     # Winter (Nov–Mar) → Wheat, Gram, Sunflower
    else:
        return "zaid"     # Summer (Mar–Jun) → Watermelon, Vegetables


# ── Core rule engine ───────────────────────────────────────────────
def generate_cultivation_tips(
    crop: str,
    temperature: float,
    humidity: float,
    soil_type: str,
    condition: str,
    field_area: float,
    lat: float,
    lon: float
) -> list[dict]:
    """
    Returns a list of contextual cultivation tips as dicts:
      { "icon": str, "title": str, "body": str, "priority": "high"|"medium"|"low" }
    """
    crop = crop.lower()
    soil_type = (soil_type or "").lower()
    condition_lower = condition.lower()
    tips = []

    region = get_mh_region(lat, lon)
    season = get_season(temperature, humidity)

    # ── Shared weather-based tips ──
    if temperature > 38:
        tips.append({
            "icon": "thermometer",
            "title": "Extreme Heat Alert",
            "body": "Temperature above 38°C. Consider irrigating in early morning or evening to reduce evaporation. Use mulching to retain soil moisture.",
            "priority": "high"
        })
    elif temperature > 32:
        tips.append({
            "icon": "sunny-outline",
            "title": "High Temperature",
            "body": f"Current temp {temperature:.0f}°C is high. Increase watering frequency and avoid fertilization during mid-day heat.",
            "priority": "medium"
        })

    if "rain" in condition_lower or humidity > 80:
        tips.append({
            "icon": "rainy-outline",
            "title": "Rain Precaution",
            "body": "Heavy rain or high humidity detected. Ensure proper field drainage to avoid waterlogging. Hold off on fungicide sprays.",
            "priority": "high" if humidity > 85 else "medium"
        })

    if "overcast" in condition_lower or "fog" in condition_lower:
        tips.append({
            "icon": "cloud-outline",
            "title": "Low Light Conditions",
            "body": "Overcast sky reduces photosynthesis. Avoid foliar spray today. Monitor for fungal diseases in humid/cloudy periods.",
            "priority": "low"
        })

    # ── Rice-specific tips ──
    if crop == "rice":
        if season == "kharif":
            tips.append({
                "icon": "water-outline",
                "title": "Kharif Rice Water Management",
                "body": "Maintain 5–7 cm standing water during tillering stage. Drain field 7 days before harvest for better grain quality.",
                "priority": "high"
            })
        if "black cotton" in soil_type or "vertisol" in soil_type:
            tips.append({
                "icon": "alert-circle-outline",
                "title": "Black Cotton Soil Warning",
                "body": "Black cotton soil retains excess water. Raise field bunds to prevent waterlogging. Consider raised bed method for Kharif rice.",
                "priority": "high"
            })
        if "red" in soil_type:
            tips.append({
                "icon": "leaf-outline",
                "title": "Red Soil Fertilization",
                "body": "Red soil is low in Nitrogen. Apply basal dose of Urea (50 kg/ha) before transplanting. Add FYM 5 tonnes/ha for organic matter.",
                "priority": "medium"
            })
        if temperature < 20:
            tips.append({
                "icon": "snow-outline",
                "title": "Cold Stress Risk for Rice",
                "body": "Temperature below 20°C can cause spikelet sterility at flowering stage. Maintain water level at 10 cm to protect roots.",
                "priority": "high"
            })
        if field_area and field_area > 2:
            tips.append({
                "icon": "grid-outline",
                "title": "Large Plot Management",
                "body": f"Your {field_area:.1f} ha rice field benefits from direct seeded rice (DSR) technique to save labor cost by 30%.",
                "priority": "medium"
            })
        if region == "coastal_konkan":
            tips.append({
                "icon": "location-outline",
                "title": "Konkan Rice Varieties",
                "body": "For Konkan region, prefer salt-tolerant varieties like Karjat 3 or Ratnagiri 24. Apply Azospirillum biofertilizer.",
                "priority": "medium"
            })

    # ── Wheat-specific tips ──
    elif crop == "wheat":
        if season == "rabi" and temperature < 15:
            tips.append({
                "icon": "snow-outline",
                "title": "Ideal Wheat Growing Conditions",
                "body": "Cool weather is perfect for wheat. Apply first irrigation (Crown Root Initiation) at 20–25 days after sowing.",
                "priority": "high"
            })
        if temperature > 30:
            tips.append({
                "icon": "thermometer",
                "title": "Terminal Heat Stress",
                "body": "Temperatures above 30°C during grain filling reduces yield. Apply one irrigation urgently and use heat-tolerant varieties like GW 496 for next season.",
                "priority": "high"
            })
        if "black cotton" in soil_type:
            tips.append({
                "icon": "leaf-outline",
                "title": "Black Cotton Soil Advantage",
                "body": "Black cotton soil is well-suited for wheat. Requires fewer irrigations due to high water-holding capacity. Apply DAP 120 kg/ha as basal fertilizer.",
                "priority": "medium"
            })
        if "alluvial" in soil_type:
            tips.append({
                "icon": "leaf-outline",
                "title": "Alluvial Soil Wheat Tips",
                "body": "Alluvial soils are excellent for wheat. Apply split doses of Nitrogen: 50% at sowing, 25% at CRI stage, 25% at jointing.",
                "priority": "medium"
            })
        if region == "nashik_valley":
            tips.append({
                "icon": "location-outline",
                "title": "Nashik Valley Wheat Advice",
                "body": "Nashik region: Prefer Lok 1 or NW 1014 wheat varieties. Sow between Nov 10–30 for optimal yield. Avoid sowing after December.",
                "priority": "medium"
            })
        if region == "marathwada":
            tips.append({
                "icon": "location-outline",
                "title": "Marathwada Wheat Tip",
                "body": "In Marathwada's black soil, 4 irrigations are sufficient. Use MACS 6222 variety for drought tolerance. Apply Sulfur (gypsum) if soil pH exceeds 8.",
                "priority": "medium"
            })
        if humidity > 70 and temperature < 20:
            tips.append({
                "icon": "warning-outline",
                "title": "Rust Disease Risk",
                "body": "High humidity with cool temperatures increases yellow/brown rust risk. Scout weekly. Apply Propiconazole@0.1% if pustules appear.",
                "priority": "high"
            })

    # ── Sugarcane-specific tips ──
    elif crop == "sugarcane":
        tips.append({
            "icon": "calendar-outline",
            "title": "Sugarcane Ratoon Management",
            "body": "After harvest, apply Nitrogen 100 kg/ha within 15 days. Earthing-up at 60 days improves yield. Avoid water stress at grand growth period (6–9 months).",
            "priority": "medium"
        })
        if temperature > 35:
            tips.append({
                "icon": "thermometer",
                "title": "Heat Stress on Sugarcane",
                "body": "High temperatures reduce sucrose content. Irrigate every 7–10 days. Stop ripener spray during extreme heat.",
                "priority": "high"
            })
        if "black cotton" in soil_type:
            tips.append({
                "icon": "leaf-outline",
                "title": "Black Cotton Soil for Sugarcane",
                "body": "Black cotton soil holds water — ideal for sugarcane. But avoid excess irrigation to prevent root rot. Maintain 15-day irrigation cycle.",
                "priority": "medium"
            })
        if "red" in soil_type or "laterite" in soil_type:
            tips.append({
                "icon": "water-outline",
                "title": "Irrigation Need in Red Soil",
                "body": "Red/laterite soils drain fast. Irrigate every 5–7 days. Apply FYM or bagasse compost 20 tonnes/ha for moisture retention.",
                "priority": "high"
            })
        if region == "western_ghats_foothills":
            tips.append({
                "icon": "location-outline",
                "title": "Pune Belt Sugarcane Tip",
                "body": "Pune/Satara region: Co 86032 and Co 94012 varieties perform best. Plant between Oct–Jan for adsali crop. Drip irrigation saves 40% water.",
                "priority": "medium"
            })
        if region == "marathwada":
            tips.append({
                "icon": "location-outline",
                "title": "Marathwada Sugarcane Advice",
                "body": "Marathwada's black soil is excellent for sugarcane. Use Phule 265 variety. Apply Trash mulching after harvest to retain moisture.",
                "priority": "medium"
            })
        if humidity < 50 and temperature > 33:
            tips.append({
                "icon": "warning-outline",
                "title": "Pest Alert – Pyrilla",
                "body": "Hot & dry conditions favor Pyrilla (hopper) infestation. Spray Chlorpyrifos 20EC @ 2.5 L/ha if 2+ hoppers per leaf are observed.",
                "priority": "high"
            })
        if field_area and field_area > 3:
            tips.append({
                "icon": "grid-outline",
                "title": "Drip Irrigation Recommendation",
                "body": f"Your {field_area:.1f} ha plot qualifies for drip irrigation subsidy in Maharashtra. Drip can reduce water use by 30% and increase sucrose content.",
                "priority": "medium"
            })

    # ── Soil-specific universal tips ──
    if "sandy" in soil_type:
        tips.append({
            "icon": "warning-outline",
            "title": "Sandy Soil Alert",
            "body": "Sandy soil loses nutrients quickly. Apply fertilizers in split doses. Use drip fertigation. Add organic compost to improve water retention.",
            "priority": "medium"
        })

    if not tips:
        tips.append({
            "icon": "checkmark-circle-outline",
            "title": "Field Monitoring",
            "body": "Current conditions appear normal. Continue regular scouting for pests and diseases. Maintain irrigation schedule as per crop stage.",
            "priority": "low"
        })

    # Sort by priority
    priority_order = {"high": 0, "medium": 1, "low": 2}
    tips.sort(key=lambda x: priority_order.get(x["priority"], 2))

    return tips[:6]  # Return top 6 most relevant tips
