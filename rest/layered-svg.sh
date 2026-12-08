#!/usr/bin/env bash
set -euo pipefail

mkdir -p output

curl -sS --max-time 300 -X POST \
  "https://generativelanguage.googleapis.com/v1beta/interactions" \
  -H "x-goog-api-key: ${GEMINI_API_KEY:?Set GEMINI_API_KEY first}" \
  -H "Content-Type: application/json" \
  -H "Api-Revision: 2026-05-20" \
  -d '{
    "model": "gemini-nano-banana-3",
    "input": "A minimalist mid-century modern poster for a jazz festival in Paris, bold geometric saxophone silhouette, warm terracotta, navy, and cream palette, clean title '\''PARIS JAZZ 2026'\''.",
    "response_modalities": ["text", "image"],
    "generation_config": {
      "image_config": {"task": "svg_layering"},
      "thinking_level": "medium"
    },
    "response_format": {
      "type": "image",
      "aspect_ratio": "3:4",
      "image_size": "2K"
    }
  }' -o /tmp/nb3_svg_resp.json

jq -r '[.steps[] | select(.type == "model_output") | .content[] | select(.type == "image" and ((.mime_type // "") | contains("svg")))][0].data' \
  /tmp/nb3_svg_resp.json | base64 -d > output/layered_poster.svg

jq -r '[.steps[] | select(.type == "model_output") | .content[] | select(.type == "image" and ((.mime_type // "") | contains("svg") | not))][0].data' \
  /tmp/nb3_svg_resp.json | base64 -d > output/layered_poster_preview.png

echo "Wrote output/layered_poster.svg and output/layered_poster_preview.png"
