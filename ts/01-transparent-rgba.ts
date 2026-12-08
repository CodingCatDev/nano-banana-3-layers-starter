import * as fs from "node:fs";
import * as path from "node:path";
import sharp from "sharp";
import { MODEL, createClient, ensureOutputDir } from "./lib.js";

async function inspectAlpha(filePath: string) {
	const { data, info } = await sharp(filePath)
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });

	let minAlpha = 255;
	let maxAlpha = 0;
	let tracePixels = 0;
	let minX = info.width;
	let minY = info.height;
	let maxX = 0;
	let maxY = 0;

	for (let i = 0; i < data.length; i += 4) {
		const alpha = data[i + 3];
		if (alpha < minAlpha) minAlpha = alpha;
		if (alpha > maxAlpha) maxAlpha = alpha;
		if (alpha > 0 && alpha < 16) {
			tracePixels++;
		} else if (alpha >= 16) {
			const px = i / 4;
			const x = px % info.width;
			const y = Math.floor(px / info.width);
			if (x < minX) minX = x;
			if (y < minY) minY = y;
			if (x > maxX) maxX = x;
			if (y > maxY) maxY = y;
		}
	}

	console.log(
		`Alpha inspection (${path.basename(filePath)}): min=${minAlpha}, max=${maxAlpha}, trace(<16)=${tracePixels}, tightBox=${maxX - minX + 1}x${maxY - minY + 1}`,
	);
}

async function main() {
	const ai = createClient();
	const outDir = ensureOutputDir();

	// 1. Generate transparent RGBA icon
	const compass = await ai.interactions.create({
		model: MODEL,
		input:
			"A brass steampunk compass game icon with crisp silhouette edges, zero white outline, zero outer glow, and zero drop shadow.",
		response_modalities: ["text", "image"],
		generation_config: { thinking_level: "medium" },
		response_format: {
			type: "image",
			background: "transparent",
			mime_type: "image/png",
			aspect_ratio: "1:1",
			image_size: "2K",
		},
	});

	const iconPath = path.join(outDir, "compass_icon.png");
	if (compass.output_image?.data) {
		fs.writeFileSync(iconPath, Buffer.from(compass.output_image.data, "base64"));
		console.log(`Saved ${iconPath}`);
		await inspectAlpha(iconPath);
	}

	// 2. Stateful multi-turn edit preserving silhouette & alpha channel
	if (compass.id) {
		const verdigris = await ai.interactions.create({
			model: MODEL,
			previous_interaction_id: compass.id,
			input:
				"Turn the brass into weathered verdigris copper. Keep the original silhouette and transparency intact.",
			response_modalities: ["text", "image"],
			generation_config: { thinking_level: "medium" },
			response_format: {
				type: "image",
				background: "transparent",
				mime_type: "image/png",
				image_size: "2K",
			},
		});

		const verdigrisPath = path.join(outDir, "compass_verdigris.png");
		if (verdigris.output_image?.data) {
			fs.writeFileSync(
				verdigrisPath,
				Buffer.from(verdigris.output_image.data, "base64"),
			);
			console.log(`Saved ${verdigrisPath}`);
			await inspectAlpha(verdigrisPath);
		}
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
