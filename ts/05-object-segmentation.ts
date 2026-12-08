import * as fs from "node:fs";
import * as path from "node:path";
import sharp from "sharp";
import { MODEL, createClient, ensureOutputDir, extractOutputs } from "./lib.js";

async function main() {
	const ai = createClient();
	const outDir = ensureOutputDir();

	// 1. Multi-object segmentation in one call
	const livingRoom = await ai.interactions.create({
		model: MODEL,
		input:
			"Clean minimalist studio corner with a mustard velvet armchair on the left, a ceramic floor lamp on the right, and a potted monstera plant.",
		response_modalities: ["text", "image"],
		response_format: {
			type: "image",
			aspect_ratio: "4:3",
			mime_type: "image/png",
			image_size: "2K",
		},
	});

	if (livingRoom.output_image?.data) {
		const roomBuf = Buffer.from(livingRoom.output_image.data, "base64");
		fs.writeFileSync(path.join(outDir, "segment_room.png"), roomBuf);

		const multi = await ai.interactions.create({
			model: MODEL,
			input: [
				{
					type: "image",
					mime_type: "image/png",
					data: livingRoom.output_image.data,
				},
				{
					type: "text",
					text:
						"Extract 3 separate full-canvas transparent cutouts from this image, returning one image per object in order: " +
						"(1) the mustard velvet armchair, (2) the ceramic floor lamp on the right, and (3) the potted monstera plant. " +
						"Keep each object at its original position and scale on a transparent background.",
				},
			],
			generation_config: { thinking_level: "high" },
			response_format: {
				type: "image",
				background: "transparent",
				mime_type: "image/png",
				image_size: "2K",
			},
		});

		extractOutputs(multi).forEach((obj, idx) => {
			const outPath = path.join(outDir, `segment_object_${idx}.png`);
			fs.writeFileSync(outPath, obj.buffer);
			console.log(`Saved ${outPath}`);
		});
	}

	// 2. Visual-markup disambiguation (Image 1 clean + Image 2 red box)
	const shelf = await ai.interactions.create({
		model: MODEL,
		input:
			"Front view of five different glass bottles lined up evenly on a dark wood shelf, studio lighting.",
		response_modalities: ["text", "image"],
		response_format: {
			type: "image",
			aspect_ratio: "4:3",
			mime_type: "image/png",
			image_size: "2K",
		},
	});

	if (shelf.output_image?.data) {
		const cleanBuf = Buffer.from(shelf.output_image.data, "base64");
		const meta = await sharp(cleanBuf).metadata();
		const w = meta.width ?? 1024;
		const h = meta.height ?? 768;

		const redBoxSvg = Buffer.from(
			`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
        <rect x="${Math.round(w * 0.4)}" y="${Math.round(h * 0.16)}" width="${Math.round(w * 0.2)}" height="${Math.round(h * 0.65)}" rx="12" fill="none" stroke="#EF4444" stroke-width="10" />
      </svg>`,
		);
		const markedBuf = await sharp(cleanBuf)
			.composite([{ input: redBoxSvg }])
			.png()
			.toBuffer();

		fs.writeFileSync(path.join(outDir, "shelf_clean.png"), cleanBuf);
		fs.writeFileSync(path.join(outDir, "shelf_marked.png"), markedBuf);

		const selected = await ai.interactions.create({
			model: MODEL,
			input: [
				{
					type: "image",
					mime_type: "image/png",
					data: shelf.output_image.data,
				},
				{
					type: "image",
					mime_type: "image/png",
					data: markedBuf.toString("base64"),
				},
				{
					type: "text",
					text:
						"Image 1 is the clean original photo. Image 2 has a red box around one specific bottle. " +
						"Extract ONLY the bottle indicated by the red box from Image 1 onto a transparent background, " +
						"keeping its original canvas position, scale, and glass highlights. Do not include the red box or any neighboring objects.",
				},
			],
			response_format: {
				type: "image",
				background: "transparent",
				mime_type: "image/png",
				image_size: "2K",
			},
		});

		if (selected.output_image?.data) {
			const bottlePath = path.join(outDir, "selected_bottle.png");
			fs.writeFileSync(
				bottlePath,
				Buffer.from(selected.output_image.data, "base64"),
			);
			console.log(`Saved ${bottlePath}`);
		}
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
