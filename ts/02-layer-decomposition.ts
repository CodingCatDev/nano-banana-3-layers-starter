import * as fs from "node:fs";
import * as path from "node:path";
import sharp from "sharp";
import { MODEL, createClient, ensureOutputDir, extractOutputs } from "./lib.js";

async function main() {
	const ai = createClient();
	const outDir = ensureOutputDir();

	// 1. Generate or load source poster (replace with fs.readFileSync if using your own image)
	console.log("Step 1: Generating flat Kyoto poster scene...");
	const poster = await ai.interactions.create({
		model: MODEL,
		input:
			"Illustrated twilight Kyoto travel poster (3:4 aspect ratio) with a glowing vermilion torii gate, " +
			"a calico cat sitting next to a stone lantern, and clean bold title lettering 'KYOTO'.",
		response_modalities: ["text", "image"],
		generation_config: { thinking_level: "medium" },
		response_format: {
			type: "image",
			aspect_ratio: "3:4",
			mime_type: "image/png",
			image_size: "2K",
		},
	});

	const posterData = poster.output_image?.data;
	if (!posterData) {
		throw new Error("Poster generation returned no image data.");
	}
	const posterPath = path.join(outDir, "poster.png");
	fs.writeFileSync(posterPath, Buffer.from(posterData, "base64"));

	// 2. Decompose into 4 registered full-canvas layers (leave background unset or "auto")
	console.log("Step 2: Splitting poster into 4 registered RGBA layers (thinking: high)...");
	const decomposed = await ai.interactions.create({
		model: MODEL,
		input: [
			{ type: "image", mime_type: "image/png", data: posterData },
			{
				type: "text",
				text:
					"Decompose this image into 4 separate full-canvas registered layers, " +
					"keeping every element at its EXACT original pixel coordinates and scale " +
					"(do not re-center, enlarge, or crop any layer): " +
					"(1) the clean, fully inpainted background with all foreground subjects and text removed, " +
					"(2) the vermilion torii gate isolated at its exact original position and size on a transparent background, " +
					"(3) the calico cat and stone lantern isolated at their exact original position and size on a transparent background, and " +
					"(4) the 'KYOTO' title lettering isolated at its exact original position and size on a transparent background.",
			},
		],
		response_modalities: ["text", "image"],
		generation_config: { thinking_level: "high" },
		response_format: {
			type: "image",
			aspect_ratio: "3:4",
			mime_type: "image/png",
			image_size: "2K",
		},
	});

	const layers = extractOutputs(decomposed);
	const savedLayers: string[] = [];
	layers.forEach((layer, idx) => {
		const outPath = path.join(outDir, `layer_${idx}.png`);
		fs.writeFileSync(outPath, layer.buffer);
		savedLayers.push(outPath);
		console.log(`Saved ${outPath}`);
	});

	if (savedLayers.length < 2) {
		throw new Error("Expected at least 2 layers from decomposition.");
	}

	// 3. Edit ONLY Layer 0 (inpainted background) while preserving camera angle and horizon
	console.log("Step 3: Swapping Layer 0 background to golden sunrise...");
	const bgB64 = fs.readFileSync(savedLayers[0], { encoding: "base64" });
	const newBg = await ai.interactions.create({
		model: MODEL,
		input: [
			{ type: "image", mime_type: "image/png", data: bgB64 },
			{
				type: "text",
				text:
					"Transform this Kyoto twilight street background into a warm golden-hour sunrise sky " +
					"with soft amber light. Keep the camera angle and horizon line identical.",
			},
		],
		response_modalities: ["text", "image"],
		response_format: {
			type: "image",
			background: "opaque",
			aspect_ratio: "3:4",
			mime_type: "image/png",
			image_size: "2K",
		},
	});

	if (!newBg.output_image?.data) {
		throw new Error("Background edit returned no image data.");
	}

	const newBgBuffer = Buffer.from(newBg.output_image.data, "base64");
	const newBgPath = path.join(outDir, "layer_0_sunrise.png");
	fs.writeFileSync(newBgPath, newBgBuffer);

	// 4. Re-composite untouched foreground layers 1..N over the swapped Layer 0 in z-order
	const base = sharp(newBgBuffer);
	const { width, height } = await base.metadata();
	const overlays = await Promise.all(
		savedLayers.slice(1).map(async (layerPath) => ({
			input: await sharp(layerPath).resize(width, height).toBuffer(),
		})),
	);

	const recompositedPath = path.join(outDir, "recomposited_kyoto_sunrise.png");
	await base.composite(overlays).png().toFile(recompositedPath);
	console.log(`Saved recomposited output: ${recompositedPath}`);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
