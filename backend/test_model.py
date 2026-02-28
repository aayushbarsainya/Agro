"""
Diagnostic script to check:
1. The model's actual input / output shape
2. What the model predicts when a solid-color dummy image is passed
3. Whether different crops give different class distributions
"""
import onnxruntime as ort
import numpy as np
from PIL import Image
import io

MODEL_PATH = "C:/Users/barsa/AgroGaurd/ML_model_files/active_efficientnet.onnx"

CROP_CLASSES = {
    "rice": ["blast", "healthy", "insect", "leaf-folder", "scald", "stripes", "tungro"],
    "wheat": ["BlackPoint", "FusariumFootRot", "HealthyLeaf", "LeafBlight", "WheatBlast"],
    "sugarcane": ["Branded Chlorosis", "Brown Spot", "Dried Leaves", "Grassy Shoot", "Healthy Leaves",
                  "Pokkah Boeng", "Sett Rot", "Viral Disease", "Yellow Leaf", "smut"]
}

s = ort.InferenceSession(MODEL_PATH, providers=['CPUExecutionProvider'])

# Check model metadata
print("=== Model I/O ===")
for inp in s.get_inputs():
    print(f"  Input: {inp.name}, shape={inp.shape}, dtype={inp.type}")
for out in s.get_outputs():
    print(f"  Output: {out.name}, shape={out.shape}, dtype={out.type}")

input_name = s.get_inputs()[0].name
num_outputs = s.get_outputs()[0].shape[1]
print(f"\nModel expects {num_outputs} output classes\n")

def preprocess(pil_image):
    """Standard ImageNet preprocessing"""
    pil_image = pil_image.resize((224, 224))
    np_img = np.array(pil_image).transpose((2, 0, 1)).astype(np.float32) / 255.0
    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32).reshape(3, 1, 1)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32).reshape(3, 1, 1)
    np_img = (np_img - mean) / std
    return np.expand_dims(np_img, axis=0)

def run(pil_image, crop_name):
    tensor = preprocess(pil_image)
    logits = s.run(None, {input_name: tensor})[0][0]
    exp = np.exp(logits - np.max(logits))
    probs = exp / exp.sum()
    class_idx = int(np.argmax(probs))
    confidence = float(probs[class_idx])

    classes = CROP_CLASSES.get(crop_name, [])
    print(f"\n=== [{crop_name.upper()}] ===")
    print(f"  Output probs ({len(probs)} classes): {np.round(probs, 4).tolist()}")
    print(f"  Top class index: {class_idx}")
    print(f"  Confidence: {confidence:.4f}")
    if class_idx < len(classes):
        print(f"  Mapped class: {classes[class_idx]}")
    else:
        known_probs = probs[:len(classes)]
        best_known = int(np.argmax(known_probs))
        print(f"  Index {class_idx} out of our {len(classes)} classes — fallback to known class: {classes[best_known]} (conf={float(known_probs[best_known]):.4f})")

# Test with a green dummy image (likely plant-like)
green_img = Image.fromarray(np.full((224, 224, 3), [34, 120, 34], dtype=np.uint8))
run(green_img, "wheat")

# Test with a yellow-brown dummy image (likely diseased plant-like)
yellow_img = Image.fromarray(np.full((224, 224, 3), [180, 140, 40], dtype=np.uint8))
run(yellow_img, "wheat")

print("\n=== Check done. ===")
