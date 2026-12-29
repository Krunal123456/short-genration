#!/usr/bin/env python3
"""Generate Tweencraft-style 2D cartoon reference images using Nano Banana / Gemini Image API."""
import base64, json, os, urllib.request, urllib.error

ENV_PATH = "/Users/krunal/Downloads/youtube_short_genration/.env"
OUT_DIR = "/Users/krunal/Downloads/youtube_short_genration/temp_render/nano_banana_refs"
os.makedirs(OUT_DIR, exist_ok=True)

api_key = None
with open(ENV_PATH, "r") as f:
    for line in f:
        if line.strip().startswith("GEMINI_API_KEY="):
            api_key = line.strip().split("=", 1)[1]
            break

if not api_key:
    raise RuntimeError("GEMINI_API_KEY not found in .env")

MODELS = [
    "gemini-2.5-flash-image",
    "gemini-2.0-flash-exp-image-generation",
    "gemini-3.1-flash-image-preview",
]

PROMPTS = [
    (
        "bg_living_room.png",
        "Modern 2D Indian cartoon animation background, cozy colorful Indian middle-class living room with sofa, "
        "curtained window, wall clock, framed photo, warm daylight, clean crisp flat vector illustration style "
        "like Tweencraft / Indian YouTube cartoon shorts, vertical 9:16 composition, NO characters, NO text."
    ),
    (
        "char_keshav.png",
        "2D Indian cartoon character illustration of a witty young Indian man named Keshav, big expressive cartoon eyes, "
        "spiky black hair, bright yellow hoodie, cheeky confident smile, clean thick dark outlines, vibrant flat shading "
        "like Tweencraft / modern 2D YouTube cartoon animation, waist-up front-three-quarter pose, "
        "isolated on a completely solid pure bright green #00FF00 chroma key background, NO text, NO props."
    ),
    (
        "char_chacha.png",
        "2D Indian cartoon character illustration of a funny strict Indian uncle / father figure with grey-streaked hair, "
        "handlebar mustache, round glasses, blue collared shirt, annoyed expressive face, clean thick dark outlines, "
        "vibrant flat shading like Tweencraft / modern 2D YouTube cartoon animation, waist-up front-three-quarter pose, "
        "isolated on a completely solid pure bright green #00FF00 chroma key background, NO text, NO props."
    ),
]

def generate_image(model, prompt):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseModalities": ["IMAGE", "TEXT"]}
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    with urllib.request.urlopen(req, timeout=90) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    for cand in data.get("candidates", []):
        for part in cand.get("content", {}).get("parts", []):
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                return base64.b64decode(inline["data"])
    raise RuntimeError(f"No image returned from {model}: {str(data)[:300]}")

working_model = None
for fname, prompt in PROMPTS:
    out_path = os.path.join(OUT_DIR, fname)
    models_to_try = [working_model] if working_model else MODELS
    for m in models_to_try:
        try:
            print(f"Generating {fname} with {m}...")
            img_bytes = generate_image(m, prompt)
            with open(out_path, "wb") as f:
                f.write(img_bytes)
            print(f"Saved {out_path} ({len(img_bytes)//1024} KB)")
            working_model = m
            break
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", errors="ignore")
            print(f"Model {m} HTTP {e.code}: {body[:250]}")
        except Exception as e:
            print(f"Model {m} failed: {e}")
    if not os.path.exists(out_path):
        raise SystemExit(f"Failed to generate {fname}")

print("All reference images generated!")
