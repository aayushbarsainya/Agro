import json
import os
import time
from deep_translator import GoogleTranslator

TARGET_LANGS = {
    'hi': 'hindi',
    'mr': 'marathi',
    'pa': 'punjabi',
    'ta': 'tamil',
    'te': 'telugu',
    'kn': 'kannada',
    'ml': 'malayalam',
    'gu': 'gujarati',
    'bn': 'bengali',
    'as': 'assamese',
    'or': 'odia',
    'kok': 'konkani'
}

LOCALES_DIR = "../agrogaurd/src/locales"
EN_FILE = os.path.join(LOCALES_DIR, "en.json")

def load_json(filepath):
    if not os.path.exists(filepath):
        return {}
    with open(filepath, 'r', encoding='utf-8') as f:
        return json.load(f)

def save_json(filepath, data):
    with open(filepath, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=4)
    print(f"Saved {filepath}")

def main():
    en_data = load_json(EN_FILE)
    
    for code, name in TARGET_LANGS.items():
        if code == 'kok':
            name = 'marathi'
            
        print(f"Translating to {name} ({code})...")
        locale_file = os.path.join(LOCALES_DIR, f"{code}.json")
        target_data = load_json(locale_file)
        
        missing_keys = [k for k in en_data.keys() if k not in target_data]
        
        if not missing_keys:
            print(f"  No missing keys for {code}.")
            continue
            
        print(f"  Found {len(missing_keys)} missing keys for {code}. Translating...")
        
        translator = GoogleTranslator(source='en', target=name)
        
        batch_size = 50
        for i in range(0, len(missing_keys), batch_size):
            batch_keys = missing_keys[i:i+batch_size]
            batch_texts = [en_data[k] for k in batch_keys]
            
            try:
                res = translator.translate_batch(batch_texts)
                for k, v in zip(batch_keys, res):
                    target_data[k] = v
                time.sleep(1)
            except Exception as e:
                print(f"  Error in batch: {e}. Falling back to single translations.")
                for k, text in zip(batch_keys, batch_texts):
                    try:
                        target_data[k] = translator.translate(text)
                    except:
                        target_data[k] = text
        
        save_json(locale_file, target_data)

if __name__ == "__main__":
    main()
