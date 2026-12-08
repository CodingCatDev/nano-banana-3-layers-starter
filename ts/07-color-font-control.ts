import * as fs from "node:fs";
import * as path from "node:path";
import { MODEL, createClient, ensureOutputDir, extractOutputs } from "./lib.js";

async function main() {
	const ai = createClient();
	const outDir = ensureOutputDir();

	// 1. Generate a clean base poster image
	const base = await ai.interactions.create({
		model: MODEL,
		input:
			"Minimalist developer conference poster on warm cream paper, geometric jacket illustration in teal, " +
			"clean uppercase title 'WEB EDGE CONF 2026' in neutral block sans-serif lettering.",
		response_modalities: ["text", "image"],
		generation_config: { thinking_level: "medium" },
		response_format: {
			type: "image",
			aspect_ratio: "3:4",
			mime_type: "image/png",
			image_size: "2K",
		},
	});

	const baseOutputs = extractOutputs(base);
	if (baseOutputs.length === 0) {
		throw new Error("Base poster generation returned no image.");
	}
	const basePath = path.join(outDir, "color_font_base.png");
	fs.writeFileSync(basePath, baseOutputs[0].buffer);
	console.log(`Saved ${basePath}`);

	// 2. Recolor to an exact HEX code (#7C3AED) and restyle typography by named font
	const styled = await ai.interactions.create({
		model: MODEL,
		previous_interaction_id: base.id,
		input:
			"Recolor the jacket trim and geometric accents to exact HEX #7C3AED and restyle the headline " +
			"'WEB EDGE CONF 2026' in bold Nunito sans-serif font, keeping background framing and layout untouched.",
		response_modalities: ["text", "image"],
		generation_config: { thinking_level: "medium" },
		response_format: {
			type: "image",
			aspect_ratio: "3:4",
			mime_type: "image/png",
			image_size: "2K",
		},
	});

	for (const output of extractOutputs(styled)) {
		const outPath = path.join(outDir, "color_font_styled.png");
		fs.writeFileSync(outPath, output.buffer);
		console.log(`Saved ${outPath}`);
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
