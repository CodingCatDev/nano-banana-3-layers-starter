#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: ./rest/decompose-layers.sh <poster.png>" >&2
  exit 1
fi

mkdir -p output
base64 < "$1" | tr -d '\n' > /tmp/nb3_poster.b64

jq -n --rawfile img /tmp/nb3_poster.b64 '{
  model: "gemini-nano-banana-3",
  input: [
    {type: "image", mime_type: "image/png", data: $img},
    {type: "text", text: "Decompose this image into 4 separate full-canvas registered layers, keeping every element at its EXACT original pixel coordinates and scale (do not re-center, enlarge, or crop any layer): (1) clean inpainted background, (2) midground structure on transparent background, (3) foreground hero subject on transparent background, (4) title lettering on transparent background."}
  ],
  generation_config: { thinking_level: "high" },
  response_format: { type: "image", aspect_ratio: "3:4", mime_type: "image/png", image_size: "2K" }
}' > /tmp/nb3_decompose_req.json

curl -sS --max-time 300 -X POST \
  "https://generativelanguage.googleapis.com/v1beta/interactions" \
  -H "x-goog-api-key: ${GEMINI_API_KEY:?Set GEMINI_API_KEY first}" \
  -H "Content-Type: application/json" \
  -H "Api-Revision: 2026-05-20" \
  -d @/tmp/nb3_decompose_req.json \
  -o /tmp/nb3_decompose_resp.json

i=0
jq -r '.steps[] | select(.type == "model_output") | .content[] | select(.type == "image") | .data' \
  /tmp/nb3_decompose_resp.json | while read -r b64; do
  printf '%s' "$b64" | base64 -d > "output/layer_${i}.png"
  echo "Wrote output/layer_${i}.png"
  i=$((i + 1))
done
