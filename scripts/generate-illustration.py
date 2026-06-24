#!/usr/bin/env python3
"""
Generador de ilustraciones 小黑 via Hugging Face FLUX.1-schnell.
Uso: python3 scripts/generate-illustration.py "tu prompt aqui" [nombre-archivo]
"""

import sys
import os
import urllib.request
import urllib.error
import json
import datetime

HF_TOKEN = os.environ.get("HF_TOKEN", "")
MODEL_URL = "https://api-inference.huggingface.co/models/black-forest-labs/FLUX.1-schnell"
OUTPUT_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "assets", "illustrations")

STYLE_PREFIX = (
    "Standalone 16:9 horizontal hand-drawn article illustration. "
    "Pure white background. Minimalist black hand-drawn wobbly line art. "
    "Lots of empty white space (40%+). Sparse handwritten annotations in red, orange, blue. "
    "Clean absurd product-sketch feeling. No gradients, no shadows, no PPT infographic, "
    "no commercial vector style, no cute mascot. "
    "Character 小黑: small solid-black blob creature with white dot eyes, thin legs, "
    "blank serious deadpan expression. Not cute. Strange and clean. "
)

def generate(prompt: str, filename: str) -> str:
    if not HF_TOKEN or HF_TOKEN == "PASTE_YOUR_TOKEN_HERE":
        print("ERROR: HF_TOKEN no configurado en .claude/settings.local.json")
        sys.exit(1)

    full_prompt = STYLE_PREFIX + prompt
    payload = json.dumps({
        "inputs": full_prompt,
        "parameters": {
            "width": 1344,
            "height": 768,
            "num_inference_steps": 4,
            "guidance_scale": 0.0
        }
    }).encode("utf-8")

    req = urllib.request.Request(
        MODEL_URL,
        data=payload,
        headers={
            "Authorization": f"Bearer {HF_TOKEN}",
            "Content-Type": "application/json",
            "x-wait-for-model": "true"
        }
    )

    print(f"Generando imagen con FLUX.1-schnell...")
    print(f"Prompt: {prompt[:80]}...")

    try:
        with urllib.request.urlopen(req, timeout=120) as response:
            image_data = response.read()
            content_type = response.headers.get("Content-Type", "")
            ext = "jpg" if "jpeg" in content_type else "png"
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="ignore")
        print(f"ERROR HTTP {e.code}: {body}")
        sys.exit(1)
    except urllib.error.URLError as e:
        print(f"ERROR de red: {e.reason}")
        sys.exit(1)

    os.makedirs(OUTPUT_DIR, exist_ok=True)
    if not filename.endswith((".jpg", ".png")):
        filename = f"{filename}.{ext}"
    output_path = os.path.join(OUTPUT_DIR, filename)

    with open(output_path, "wb") as f:
        f.write(image_data)

    print(f"Imagen guardada en: {output_path}")
    return output_path


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Uso: python3 scripts/generate-illustration.py 'prompt' [nombre]")
        sys.exit(1)

    prompt = sys.argv[1]
    timestamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    filename = sys.argv[2] if len(sys.argv) > 2 else f"illustration-{timestamp}"

    generate(prompt, filename)
