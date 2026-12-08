import * as fs from "node:fs";
import * as path from "node:path";
import { MODEL, createClient, ensureOutputDir, extractOutputs } from "./lib.js";

async function main() {
	const ai = createClient();
	const outDir = ensureOutputDir();

	// Single-turn only when task is "svg_layering"
	const interaction = await ai.interactions.create({
		model: MODEL,
		input:
			"A minimalist mid-century modern poster for a jazz festival in Paris, " +
			"bold geometric saxophone silhouette, warm terracotta, navy, and cream palette, " +
			"clean title 'PARIS JAZZ 2026'.",
		response_modalities: ["text", "image"],
		generation_config: {
			image_config: { task: "svg_layering" },
			thinking_level: "medium",
		},
		response_format: {
			type: "image",
			aspect_ratio: "3:4",
			image_size: "2K",
		},
	});

	for (const output of extractOutputs(interaction)) {
		const isSvg = output.mimeType.includes("svg");
		const outPath = path.join(
			outDir,
			isSvg ? "layered_poster.svg" : "layered_poster_preview.png",
		);
		fs.writeFileSync(outPath, output.buffer);
		console.log(`Saved ${outPath} (${output.mimeType})`);
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
