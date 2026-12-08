import * as fs from "node:fs";
import * as path from "node:path";
import sharp from "sharp";
import { MODEL, createClient, ensureOutputDir } from "./lib.js";

async function createDemoMask(width: number, height: number): Promise<Buffer> {
	const svgMask = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="#000000" />
    <rect x="${Math.round(width * 0.35)}" y="${Math.round(height * 0.35)}" width="${Math.round(width * 0.3)}" height="${Math.round(height * 0.35)}" rx="24" fill="#FFFFFF" />
  </svg>`;
	return sharp(Buffer.from(svgMask)).png().toBuffer();
}

async function main() {
	const ai = createClient();
	const outDir = ensureOutputDir();

	// 1. Create a base workshop scene (or pass your own 512x512..2K PNG)
	const base = await ai.interactions.create({
		model: MODEL,
		input:
			"Cozy sunlit craftsman workshop desk with a cracked blue ceramic mug in the center, wooden shelf, and sketchbook on the right.",
		response_modalities: ["text", "image"],
		response_format: {
			type: "image",
			aspect_ratio: "4:3",
			mime_type: "image/png",
			image_size: "2K",
		},
	});

	const baseData = base.output_image?.data;
	if (!baseData) {
		throw new Error("Base workshop image returned no data.");
	}
	const baseBuf = Buffer.from(baseData, "base64");
	const meta = await sharp(baseBuf).metadata();
	const width = meta.width ?? 1024;
	const height = meta.height ?? 768;

	// 2. Build lossless PNG binary mask with exact matching dimensions (white > 127 edits)
	const maskBuf = await createDemoMask(width, height);
	fs.writeFileSync(path.join(outDir, "hard_mask_base.png"), baseBuf);
	fs.writeFileSync(path.join(outDir, "hard_mask_binary.png"), maskBuf);

	// 3. Apply hard-masked replacement
	const edited = await ai.interactions.create({
		model: MODEL,
		input: [
			{
				type: "image",
				mime_type: "image/png",
				data: baseData,
				annotations: [{ type: "image_metadata", reference_type: "base_image" }],
			},
			{
				type: "image",
				mime_type: "image/png",
				data: maskBuf.toString("base64"),
				annotations: [{ type: "image_metadata", reference_type: "mask" }],
			},
			{
				type: "text",
				text:
					"Replace the cracked blue mug inside the masked area with a matte terracotta ceramic mug " +
					"with a carved leaf pattern, matching the soft workshop lighting.",
			},
		],
		response_modalities: ["text", "image"],
		generation_config: { thinking_level: "medium" },
		response_format: {
			type: "image",
			mime_type: "image/png",
			image_size: "2K",
		},
	});

	if (edited.output_image?.data) {
		const outPath = path.join(outDir, "hard_mask_edited.png");
		fs.writeFileSync(outPath, Buffer.from(edited.output_image.data, "base64"));
		console.log(`Saved ${outPath}`);
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
