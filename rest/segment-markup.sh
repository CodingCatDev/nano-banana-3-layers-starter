#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "Usage: ./rest/segment-markup.sh <clean.png> <marked.png>" >&2
  exit 1
fi

mkdir -p output
base64 < "$1" | tr -d '\n' > /tmp/nb3_clean.b64
base64 < "$2" | tr -d '\n' > /tmp/nb3_marked.b64

jq -n \
  --rawfile clean /tmp/nb3_clean.b64 \
  --rawfile marked /tmp/nb3_marked.b64 '{
  model: "gemini-nano-banana-3",
  input: [
    {type: "image", mime_type: "image/png", data: $clean},
    {type: "image", mime_type: "image/png", data: $marked},
    {type: "text", text: "Image 1 is the clean original photo. Image 2 has a red box around one specific object. Extract ONLY the object indicated by the red box from Image 1 onto a transparent background, keeping its original canvas position, scale, and specular highlights. Do not include the red box or any neighboring objects."}
  ],
  response_modalities: ["text", "image"],
  response_format: {
    type: "image",
    background: "transparent",
    mime_type: "image/png",
    image_size: "2K"
  }
}' > /tmp/nb3_seg_req.json

curl -sS --max-time 300 -X POST \
  "https://generativelanguage.googleapis.com/v1beta/interactions" \
  -H "x-goog-api-key: ${GEMINI_API_KEY:?Set GEMINI_API_KEY first}" \
  -H "Content-Type: application/json" \
  -H "Api-Revision: 2026-05-20" \
  -d @/tmp/nb3_seg_req.json \
  -o /tmp/nb3_seg_resp.json

jq -r '[.steps[] | select(.type == "model_output") | .content[] | select(.type == "image")][0].data' \
  /tmp/nb3_seg_resp.json | base64 -d > output/selected_cutout.png

echo "Wrote output/selected_cutout.png"
