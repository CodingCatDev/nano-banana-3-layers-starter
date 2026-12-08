import base64
import os
from google import genai

os.makedirs("output", exist_ok=True)
client = genai.Client(http_options={"api_version": "v1beta", "timeout": 300_000})

interaction = client.interactions.create(
    model="gemini-nano-banana-3",
    input=(
        "A minimalist mid-century modern poster for a jazz festival in Paris, "
        "bold geometric saxophone silhouette, warm terracotta, navy, and cream palette, "
        "clean title 'PARIS JAZZ 2026'."
    ),
    response_modalities=["text", "image"],
    generation_config={
        "image_config": {"task": "svg_layering"},
        "thinking_level": "medium",
    },
    response_format={
        "type": "image",
        "aspect_ratio": "3:4",
        "image_size": "2K",
    },
)

for step in interaction.steps or []:
    if step.type != "model_output":
        continue
    for item in step.content or []:
        if item.type == "image" and item.data:
            out_path = (
                "output/layered_poster.svg"
                if "svg" in str(item.mime_type or "")
                else "output/layered_poster_preview.png"
            )
            with open(out_path, "wb") as f:
                f.write(base64.b64decode(item.data))
            print(f"Saved {out_path}")
