# Nano Banana 3 (`gemini-nano-banana-3`) Layers, SVG & 8K Starter

Companion starter repository for the CodingCat.dev blog post:
**[Nano Banana 3 in Practice: Layer Decomposition, Editable SVGs, Hard Masks, and 8K on the Gemini Interactions API](https://codingcat.dev/post/nano-banana-3-layers-svg-8k-interactions-api)**

## What This Starter Covers

| Capability | Endpoint / Config | TypeScript Example | Python Example |
| :--- | :--- | :--- | :--- |
| **Native Alpha Transparency & Stateful Follow-Ups** | `response_format.background: "transparent"` + `previous_interaction_id` | [`ts/01-transparent-rgba.ts`](./ts/01-transparent-rgba.ts) | [`python/01_transparent_rgba.py`](./python/01_transparent_rgba.py) |
| **3 to 6 Layer Decomposition & Layer 0 Swap** | `thinking_level: "high"` + `steps[].content[]` + `sharp` z-composite | [`ts/02-layer-decomposition.ts`](./ts/02-layer-decomposition.ts) | [`python/02_layer_decomposition.py`](./python/02_layer_decomposition.py) |
| **Layered SVG Generation** | `generation_config.image_config.task: "svg_layering"` (single-turn) | [`ts/03-layered-svg.ts`](./ts/03-layered-svg.ts) | [`python/03_layered_svg.py`](./python/03_layered_svg.py) |
| **Hard Mask-Based Editing** | `annotations: [{ type: "image_metadata", reference_type: "base_image" \| "mask" }]` | [`ts/04-hard-mask-edit.ts`](./ts/04-hard-mask-edit.ts) | [`python/04_hard_mask_edit.py`](./python/04_hard_mask_edit.py) |
| **Multi-Object & Visual-Markup Segmentation** | Clean Image 1 + Red-Box Image 2 + `background: "transparent"` | [`ts/05-object-segmentation.ts`](./ts/05-object-segmentation.ts) | [`rest/segment-markup.sh`](./rest/segment-markup.sh) |
| **Direct 4K & 8K Upsampling** | `generation_config.image_config.task: "upscale"` (image-only input, omit `aspect_ratio`) | [`ts/06-direct-upscale.ts`](./ts/06-direct-upscale.ts) | Use `task="upscale"` on `v1beta` |
| **Exact HEX Color & Named Font Control** | Multi-turn `previous_interaction_id` with exact `#HEX` & font prompts | [`ts/07-color-font-control.ts`](./ts/07-color-font-control.ts) | Prompt `#7C3AED` + named typeface |

## Quickstart (TypeScript & `@google/genai@3.8.0`)

```bash
pnpm install
cp .env.example .env
export GEMINI_API_KEY="your_paid_tier_api_key"

pnpm demo:transparent
pnpm demo:layers
pnpm demo:svg
pnpm demo:mask
pnpm demo:segment
pnpm demo:upscale
pnpm demo:color-font
```

## Quickstart (Python)

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export GEMINI_API_KEY="your_paid_tier_api_key"

python python/01_transparent_rgba.py
python python/03_layered_svg.py
```

## Official Paid-Tier Pricing (`gemini-nano-banana-3`)

| Tier / Resolution | Tokens per Output Image | Standard Rate | Batch Rate (50% Off) |
| :--- | :--- | :--- | :--- |
| **Input (Text / Image / Video)** | Varies by modality | `$1.50` / 1M tokens | `$0.75` / 1M tokens |
| **Output Text & Thinking** | Varies by thinking level | `$7.50` / 1M tokens | `$3.75` / 1M tokens |
| **1K Image (`1024x1024`)** | 1,120 tokens | `$0.0336` per image | `$0.0168` per image |
| **2K Image (`2048x2048`)** | 1,680 tokens | `$0.0504` per image | `$0.0252` per image |
| **4K Image (`4096x4096`)** | 3,780 tokens | `$0.113` per image | `$0.0567` per image |
| **8K Image (`8192x8192`)** | 11,340 tokens | `$0.3402` per image | `$0.1701` per image |

## Official Google Documentation

- [Gemini Nano Banana 3 Model Card](https://aistudio.google.com/docs/models/gemini-nano-banana-3)
- [Gemini API Image Generation Guide](https://aistudio.google.com/docs/image-generation)
- [Nano Banana 3 Announcement](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/)
- [Gemini App Image Experience Announcement](https://blog.google/innovation-and-ai/products/gemini-app/nano-banana-3-gemini-app/)
- [Google Antigravity: Nano Banana 3](https://antigravity.google/blog/nano-banana-3/)
- [Developer's Guide to Nano Banana 3 (Google Cloud)](https://cloud.google.com/blog/topics/developers-practitioners/devs-guide-to-nano-banana-3)
- [Ultimate Prompting Guide for Nano Banana](https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana)
- [Gemini for Business & Enterprise Scale Blog](https://cloud.google.com/blog/products/ai-machine-learning/announcing-nano-banana-3)
- [Google Pics x Nano Banana 3](https://blog.google/products/workspace/nano-banana-google-pics)
- [SynthID Detector](https://synthid.com/)
