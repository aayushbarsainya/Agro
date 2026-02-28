import os
import io
import cv2
import numpy as np
from PIL import Image
import onnxruntime as ort
import time
import requests
import base64

# Set a dedicated file location to store the active model on the server disk dynamically
BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
EFFNET_MODEL_PATH = os.path.join(BASE_DIR, "ML_model_files", "active_efficientnet.onnx")

# Model CDNs by Crop
MODEL_URLS = {
    "rice": "https://hlrydrztcijsrzezechf.supabase.co/storage/v1/object/public/agroguard-models/efficientnet_b0_best_v2_merged.onnx",
    "wheat": "https://hlrydrztcijsrzezechf.supabase.co/storage/v1/object/public/agroguard-models/efficientnet_b0_whEAT.onnx",
    "sugarcane": "https://hlrydrztcijsrzezechf.supabase.co/storage/v1/object/public/agroguard-models/efficientnet_b0_sUGARCANE.onnx"
}

# Trained classes by Crop
CROP_CLASSES = {
    "rice": ["blast", "healthy", "insect", "leaf-folder", "scald", "stripes", "tungro"],
    "wheat": [
        "Aphid",
        "Mite",
        "Stem Fly",
        "Black Rust",
        "Brown Rust",
        "Yellow Rust",
        "Smut",
        "Common Root Rot",
        "Helminthosporium Leaf Blight",
        "Wheat Blast",
        "Fusarium Head Blight",
        "Septoria Leaf Blotch",
        "Spot Blotch",
        "Tan Spot",
        "Powdery Mildew",
    ],
    "sugarcane": ["Branded Chlorosis", "Brown Spot", "Dried Leaves", "Grassy Shoot", "Healthy Leaves", "Pokkah Boeng", "Sett Rot", "Viral Disease", "Yellow Leaf", "smut"]
}

class InferenceEngine:
    def __init__(self):
        self.effnet_session = None
        self.current_crop: str | None = None

    def _load_models(self, crop_type: str):
        if crop_type not in MODEL_URLS:
            crop_type = "rice" # Default fallback
            
        if not self.effnet_session or self.current_crop != crop_type:
            print(f"Loading EfficientNet model for {crop_type}...")
            
            # Download new model from CDN if switching crops
            url = MODEL_URLS[crop_type]
            print(f"Downloading model from {url}...")
            response = requests.get(url, stream=True)
            response.raise_for_status()
            
            # Determine directory and ensure it exists
            model_dir = os.path.dirname(EFFNET_MODEL_PATH)
            os.makedirs(model_dir, exist_ok=True)
            
            # Save the new model (overwriting the old one to save space)
            with open(EFFNET_MODEL_PATH, 'wb') as f:
                for chunk in response.iter_content(chunk_size=8192):
                    f.write(chunk)
            print(f"Saved active model to {EFFNET_MODEL_PATH}")
            
            self.effnet_session = ort.InferenceSession(EFFNET_MODEL_PATH, providers=['CPUExecutionProvider'])
            self.current_crop = crop_type

    def process_image(self, image_bytes: bytes, crop_type: str = "rice"):
        start_time = time.time()
        print(f"\n[{time.time()-start_time:.2f}s] Starting image processing pipeline for {crop_type}...")
        self._load_models(crop_type)
        print(f"[{time.time()-start_time:.2f}s] Models loaded for {self.current_crop}.")

        # 1. Load Image
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        img_w, img_h = image.size
        print(f"[{time.time()-start_time:.2f}s] Image decaded: {img_w}x{img_h}")

        # 2. EfficientNet Preprocessing (1, 3, 224, 224)
        print(f"[{time.time()-start_time:.2f}s] Starting EfficientNet Preprocessing...")
        effnet_img = image.resize((224, 224))
        effnet_np = np.array(effnet_img)
        effnet_np = effnet_np.transpose((2, 0, 1))
        # ImageNet normalization
        effnet_np = effnet_np.astype(np.float32) / 255.0
        mean = np.array([0.485, 0.456, 0.406]).reshape(3, 1, 1).astype(np.float32)
        std = np.array([0.229, 0.224, 0.225]).reshape(3, 1, 1).astype(np.float32)
        effnet_np = (effnet_np - mean) / std
        effnet_np = np.expand_dims(effnet_np, axis=0)
        print(f"[{time.time()-start_time:.2f}s] EfficientNet Preprocessing complete.")

        # 5. EfficientNet Inference
        eff_inputs = {self.effnet_session.get_inputs()[0].name: effnet_np}
        eff_outputs = self.effnet_session.run(None, eff_inputs)[0] # Shape (1, 7)
        print(f"[{time.time()-start_time:.2f}s] EfficientNet Inference complete (Output shape: {eff_outputs.shape}).")
        
        # Apply softmax to get probabilities
        logits = eff_outputs[0]
        exp_logits = np.exp(logits - np.max(logits))
        probs = exp_logits / exp_logits.sum()
        
        class_idx = np.argmax(probs)
        confidence = float(probs[class_idx])
        
        # Get appropriate classes for the current crop
        classes = CROP_CLASSES.get(self.current_crop, CROP_CLASSES["rice"])
        
        # Fallback if the ONNX model outputs more classes than we have mapped
        if class_idx < len(classes):
            disease_name = classes[class_idx]
        else:
            # If the winning index is outside our known classes, 
            # find the best matching known class instead as a fallback
            known_probs = probs[:len(classes)]
            best_known_idx = np.argmax(known_probs)
            disease_name = classes[best_known_idx]
            confidence = float(known_probs[best_known_idx])

        # Determine risk and advisory
        if confidence >= 0.80:
            risk_level = "High"
        elif confidence > 0.50:
            risk_level = "Medium"
        else:
            risk_level = "Low"
            
        advisory = "Crop is healthy." if disease_name.lower() == "healthy" else f"Detected {disease_name.capitalize()}. Consult agricultural extension for suitable management."

        # Flag low confidence images for review
        if risk_level == "Low":
            flagged_dir = os.path.join(os.path.dirname(__file__), "..", "..", "flagged_images")
            os.makedirs(flagged_dir, exist_ok=True)
            timestamp = int(time.time())
            flagged_path = os.path.join(flagged_dir, f"flagged_{timestamp}.jpg")
            image.save(flagged_path, format="JPEG")
            print(f"[{time.time()-start_time:.2f}s] Saved low-confidence image to {flagged_path}")

        # Base64 encode the image to send back to the frontend
        buffered = io.BytesIO()
        image.save(buffered, format="JPEG")
        img_str = base64.b64encode(buffered.getvalue()).decode("utf-8")

        return {
            "diseaseName": disease_name,
            "confidence": confidence,
            "riskLevel": risk_level,
            "advisory": advisory,
            "croppedImage": f"data:image/jpeg;base64,{img_str}"
        }

engine = InferenceEngine()

def run_diagnosis(image_bytes: bytes, crop_type: str = "rice") -> dict:
    return engine.process_image(image_bytes, crop_type)
