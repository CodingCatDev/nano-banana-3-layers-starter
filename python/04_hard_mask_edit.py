import base64
import os
import sys
from google import genai

if len(sys.argv) < 3:
    print("Usage: python python/04_hard_mask_edit.py <base_photo.png> <binary_mask.png>")
    sys.exit(1)

os.makedirs("output", exist_ok=True)
client = genai.Client(http_options={"api_version": "v1beta", "timeout": 300_000})

with open(sys.argv[1], "rb") as f:
    base_b64 = base64.b64encode(f.read()).decode("utf-8")
with open(sys.argv[2], "rb") as f:
    mask_b64 = base64.b64encode(f.read()).decode("utf-8")

interaction = client.interactions.create(
    model="gemini-nano-banana-3",
    input=[
        {
            "type": "image",
            "mime_type": "image/png",
            "data": base_b64,
            "annotations": [{"type": "image_metadata", "reference_type": "base_image"}],
        },
        {
            "type": "image",
            "mime_type": "image/png",
            "data": mask_b64,
            "annotations": [{"type": "image_metadata", "reference_type": "mask"}],
        },
        {
            "type": "text",
            "text": (
                "Replace the cracked blue mug inside the masked area with a matte "
                "terracotta ceramic mug with a carved leaf pattern, matching the soft workshop lighting."
            ),
        },
    ],
    response_modalities=["text", "image"],
    generation_config={"thinking_level": "medium"},
    response_format={"type": "image", "mime_type": "image/png", "image_size": "2K"},
)

if interaction.output_image and interaction.output_image.data:
    with open("output/edited_mug.png", "wb") as f:
        f.write(base64.b64decode(interaction.output_image.data))
    print("Saved output/edited_mug.png")
