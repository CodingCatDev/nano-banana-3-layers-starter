import base64
import os
import sys
from google import genai
from PIL import Image

if len(sys.argv) < 2:
    print("Usage: python python/02_layer_decomposition.py <input_poster.png>")
    sys.exit(1)

os.makedirs("output", exist_ok=True)
client = genai.Client(http_options={"api_version": "v1beta", "timeout": 300_000})

with open(sys.argv[1], "rb") as f:
    image_b64 = base64.b64encode(f.read()).decode("utf-8")

interaction = client.interactions.create(
    model="gemini-nano-banana-3",
    input=[
        {"type": "image", "mime_type": "image/png", "data": image_b64},
        {
            "type": "text",
            "text": (
                "Decompose this image into 4 separate full-canvas registered layers, "
                "keeping every element at its EXACT original pixel coordinates and scale "
                "(do not re-center, enlarge, or crop any layer): "
                "(1) the clean, fully inpainted background with all foreground subjects and text removed, "
                "(2) the vermilion torii gate isolated at its exact original position and size on a transparent background, "
                "(3) the calico cat and stone lantern isolated at their exact original position and size on a transparent background, and "
                "(4) the title lettering isolated at its exact original position and size on a transparent background."
            ),
        },
    ],
    generation_config={"thinking_level": "high"},
    response_format={
        "type": "image",
        "aspect_ratio": "3:4",
        "mime_type": "image/png",
        "image_size": "2K",
    },
)

layer_files = []
for step in interaction.steps or []:
    if step.type != "model_output":
        continue
    for block in step.content or []:
        if block.type == "image" and block.data:
            idx = len(layer_files)
            out_path = f"output/layer_{idx}.png"
            with open(out_path, "wb") as f:
                f.write(base64.b64decode(block.data))
            layer_files.append(out_path)
            print(f"Saved {out_path}")

if len(layer_files) >= 2:
    canvas = Image.open(layer_files[0]).convert("RGBA")
    for p in layer_files[1:]:
        fg = Image.open(p).convert("RGBA")
        if fg.size != canvas.size:
            fg = fg.resize(canvas.size, Image.Resampling.LANCZOS)
        canvas = Image.alpha_composite(canvas, fg)
    canvas.save("output/recomposited_from_layers.png")
    print("Saved output/recomposited_from_layers.png")
