import base64
import os
from google import genai

os.makedirs("output", exist_ok=True)
client = genai.Client(http_options={"api_version": "v1beta", "timeout": 300_000})

compass = client.interactions.create(
    model="gemini-nano-banana-3",
    input=(
        "A brass steampunk compass game icon with crisp silhouette edges, "
        "zero white outline, zero outer glow, and zero drop shadow."
    ),
    response_format={
        "type": "image",
        "background": "transparent",
        "mime_type": "image/png",
        "aspect_ratio": "1:1",
        "image_size": "2K",
    },
)

with open("output/compass_icon.png", "wb") as f:
    f.write(base64.b64decode(compass.output_image.data))

edited = client.interactions.create(
    model="gemini-nano-banana-3",
    previous_interaction_id=compass.id,
    input="Turn the brass into weathered verdigris copper. Keep the original silhouette and transparency intact.",
    response_format={
        "type": "image",
        "background": "transparent",
        "mime_type": "image/png",
        "image_size": "2K",
    },
)

with open("output/compass_verdigris.png", "wb") as f:
    f.write(base64.b64decode(edited.output_image.data))
print("Saved output/compass_icon.png and output/compass_verdigris.png")
