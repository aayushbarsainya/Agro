import requests
import json
import base64

SARVAM_API_KEY = "YOUR_KEY"
SARVAM_BASE = "https://api.sarvam.ai"

# Language code mapping: app language key → Sarvam BCP-47 code
LANG_MAP = {
    "en": "en-IN",
    "hi": "hi-IN",
    "mr": "mr-IN",
    "te": "te-IN",
    "ta": "ta-IN",
    "kn": "kn-IN",
    "gu": "gu-IN",
    "pa": "pa-IN",
    "bn": "bn-IN",
    "or": "or-IN",
    "ml": "ml-IN",
}

def get_sarvam_lang(app_lang: str) -> str:
    """Convert app language code to Sarvam BCP-47 code."""
    return LANG_MAP.get(app_lang.lower(), "en-IN")


def build_farmer_system_prompt(context: dict, sarvam_lang: str) -> str:
    """Build a rich system prompt injecting all farmer context."""
    lang_name_map = {
        "hi-IN": "Hindi", "mr-IN": "Marathi", "en-IN": "English",
        "te-IN": "Telugu", "ta-IN": "Tamil", "kn-IN": "Kannada",
        "gu-IN": "Gujarati", "pa-IN": "Punjabi", "bn-IN": "Bengali",
    }
    lang_name = lang_name_map.get(sarvam_lang, "English")

    crop        = context.get("crop", "Unknown")
    farm_area   = context.get("farm_area", "Unknown")
    soil_type   = context.get("soil_type", "Unknown")
    temperature = context.get("temperature", "Unknown")
    humidity    = context.get("humidity", "Unknown")
    condition   = context.get("weather_condition", "Unknown")
    location    = context.get("location", "Maharashtra, India")
    risk_level  = context.get("risk_level", "Unknown")
    risk_score  = context.get("risk_score", "Unknown")
    recent_disease = context.get("recent_disease", "None reported")

    return f"""You are AgroGuard AI — a smart agricultural assistant built for Indian farmers.
You MUST respond ONLY in {lang_name} (BCP-47: {sarvam_lang}). Never switch to any other language.
Be concise, practical, and empathetic. Use simple language a farmer can understand.
Avoid jargon. When recommending chemicals/fertilizers, always mention safe usage.

CURRENT FARMER CONTEXT:
- Active Crop: {crop}
- Farm Area: {farm_area} hectares
- Soil Type: {soil_type}
- Location: {location}
- Current Weather: {condition}, {temperature}°C, Humidity {humidity}%
- Disease/Pest Risk Level: {risk_level}
- Risk Score: {risk_score}/100
- Recent Disease Detected: {recent_disease}

Use this context to give hyper-personalized answers about: crop diseases, pest management,
irrigation, fertilizers, weather-based advisories, and market/selling guidance.
Always relate your answer to the farmer's current situation above."""


def chat_with_sarvam(message: str, context: dict, language: str, history: list) -> str:
    """
    Send a message to Sarvam AI chat completions and return the reply text.
    `history` is a list of {"role": "user"|"assistant", "content": "..."} dicts.
    """
    sarvam_lang = get_sarvam_lang(language)
    system_prompt = build_farmer_system_prompt(context, sarvam_lang)

    messages = [{"role": "system", "content": system_prompt}]
    messages.extend(history[-10:])  # Keep last 10 turns for context window
    messages.append({"role": "user", "content": message})

    headers = {
        "Authorization": f"Bearer {SARVAM_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": "sarvam-m",
        "messages": messages,
        "max_tokens": 512,
        "temperature": 0.5,
    }

    resp = requests.post(f"{SARVAM_BASE}/v1/chat/completions", headers=headers, json=payload, timeout=30)
    resp.raise_for_status()
    data = resp.json()
    return data["choices"][0]["message"]["content"].strip()


def speech_to_text(audio_base64: str, language: str) -> str:
    """
    Convert base64-encoded audio (wav/webm/mp3) to text using Sarvam Saarika STT.
    Returns transcribed text.
    """
    sarvam_lang = get_sarvam_lang(language)
    audio_bytes = base64.b64decode(audio_base64)

    headers = {"api-subscription-key": SARVAM_API_KEY}
    files = {"file": ("audio.wav", audio_bytes, "audio/wav")}
    data = {
        "model": "saarika:v2",
        "language_code": sarvam_lang,
    }

    resp = requests.post(f"{SARVAM_BASE}/speech-to-text", headers=headers, files=files, data=data, timeout=30)
    resp.raise_for_status()
    result = resp.json()
    return result.get("transcript", "")


def text_to_speech(text: str, language: str) -> str:
    """
    Convert text to speech using Sarvam Bulbul TTS.
    Returns base64-encoded WAV audio string.
    """
    sarvam_lang = get_sarvam_lang(language)

    # Pick a neutral female voice for each language
    speaker_map = {
        "hi-IN": "meera", "mr-IN": "meera", "en-IN": "meera",
        "te-IN": "meera", "ta-IN": "meera", "kn-IN": "meera",
    }
    speaker = speaker_map.get(sarvam_lang, "meera")

    headers = {
        "api-subscription-key": SARVAM_API_KEY,
        "Content-Type": "application/json",
    }
    payload = {
        "inputs": [text[:2500]],  # Bulbul v3 limit
        "target_language_code": sarvam_lang,
        "speaker": speaker,
        "pitch": 0,
        "pace": 1.0,
        "loudness": 1.5,
        "speech_sample_rate": 22050,
        "enable_preprocessing": True,
        "model": "bulbul:v1",
    }

    resp = requests.post(f"{SARVAM_BASE}/text-to-speech", headers=headers, json=payload, timeout=30)
    resp.raise_for_status()
    result = resp.json()
    audios = result.get("audios", [])
    return audios[0] if audios else ""
