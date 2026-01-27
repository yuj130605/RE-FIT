import os
import time
from dotenv import load_dotenv
from google import genai
from google.genai import types
from PIL import Image
import io

# Load environment variables from .env file
load_dotenv()

# Configuration
API_KEY = os.getenv("GEMINI_API_KEY")
MODEL_ID = "gemini-3-pro-image-preview"
OUTPUT_DIR = "avatars"

if not API_KEY:
    raise ValueError("GEMINI_API_KEY not found in .env file. Please check ai/.env")

# Initialize Client
client = genai.Client(api_key=API_KEY)

# Ensure output directory exists
os.makedirs(OUTPUT_DIR, exist_ok=True)


BODY_TYPES = {
    "Male": {
        1: {"desc": "very slender male, skinny build, ectomorph, lean muscle, narrow frame, flat chest", "height": 175, "weight": 55},
        2: {"desc": "average male build, ordinary physique, moderate shoulders", "height": 175, "weight": 70},
        3: {"desc": "muscular male build, athletic, broad shoulders, defined muscles, V-taper back", "height": 178, "weight": 82},
        4: {"desc": "chubby male, soft round physique, endomorph, thicker waist", "height": 175, "weight": 95},
        5: {"desc": "obese male, heavy build, large frame, significant body mass", "height": 175, "weight": 115},
    },
    "Female": {
        1: {"desc": "very slender female, skinny build, ectomorph, delicate frame, narrow waist, flat chest, slim hips", "height": 162, "weight": 45},
        2: {"desc": "average female build, ordinary physique, subtle curves", "height": 162, "weight": 54},
        3: {"desc": "muscular female build, athletic, toned limbs, defined feminine muscles, athletic curves", "height": 165, "weight": 60},
        4: {"desc": "chubby female, soft round physique, endomorph, curvy figure", "height": 162, "weight": 72},
        5: {"desc": "obese female, heavy build, large frame, full figure", "height": 162, "weight": 90},
    }
}

TEMPLATE = """
A masterpiece, best quality, ultra-detailed 3D game character avatar generated with the following specifications:

**1. VISUAL STYLE & COMPOSITION (Clean 3D Render):**
- **Texture & Quality**: Pristine clean render, smooth textures, noiseless, studio lighting setup to minimize shadows noise.
- Render Engine Style: Unreal Engine 5, Octane Render, Ray Tracing.
- **Composition**: Full-body shot, front view or 3/4 view.

**2. CHARACTER IDENTITY:**
- Age: 20s
- Ethnicity: Korean
- Gender: {gender}
- **Face & Hair**: Neat, sporty hairstyle. Attractive, smooth skin texture, expressive eyes.

**3. PHYSIQUE & OUTFIT:**
- Body: **{body_desc}**. Visually representing {height}cm tall and {weight}kg weight.
- **Anatomy**: Emphasis on **anatomically correct proportions for a {gender}** with this specific build.
- Outfit: Wearing a plain white sleeveless t-shirt and white short athletic shorts that fit the body closely.
- Cloth Texture: High-quality, smooth fabric simulation without noisy patterns.

**4. TECHNICAL DETAILS:**
- 8k resolution, sharp focus, cinema 4d, supersampling.
- **Negative Prompt:** chromatic aberration, color noise, chromatic noise, film grain, ISO noise, dithering, artifacts, blurry, textured paper effect, low quality, distortion, bad anatomy, messy background.
"""

def generate_avatar(gender, body_id, specs):
    prompt = TEMPLATE.format(
        gender=gender,
        body_desc=specs["desc"],
        height=specs["height"],
        weight=specs["weight"]
    )
    
    print(f"Generating {gender} - Body Type {body_id}...")
    
    try:
        response = client.models.generate_content(
            model=MODEL_ID,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_modalities=["IMAGE"],
                image_config=types.ImageConfig(
                    aspect_ratio="9:16",
                    image_size="2K" 
                )
            )
        )
        
        saved = False
        if response.parts:
            for part in response.parts:
                if image := part.as_image():
                    file_path = os.path.join(OUTPUT_DIR, f"{gender}_BodyType_{body_id}.png")
                    image.save(file_path)
                    print(f"Saved to {file_path}")
                    saved = True
                    break # Just save the first one
        
        if not saved:
             print(f"No image returned for {gender} {body_id}")

    except Exception as e:
        print(f"Error generating {gender} {body_id}: {e}")

def main():
    print("Starting Avatar Generation (Sequential)...")
    print(f"Model: {MODEL_ID}")
    
    for gender in ["Male", "Female"]:
        for body_id in range(1, 6):
            specs = BODY_TYPES[gender][body_id]
            generate_avatar(gender, body_id, specs)
            time.sleep(2) # Short pause
            
    print("All done!")

if __name__ == "__main__":
    main()
