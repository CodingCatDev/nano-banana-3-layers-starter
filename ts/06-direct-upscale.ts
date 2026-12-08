import * as fs from "node:fs";
import * as path from "node:path";
import { MODEL, createClient, ensureOutputDir } from "./lib.js";

async function main() {
	const ai = createClient();
	const outDir = ensureOutputDir();

	// Generate a 2K source (required minimum input size when targeting 8K direct upscale)
	const base2k = await ai.interactions.create({
		model: MODEL,
		input:
			"Architectural photograph of a sunlit Victorian botanical conservatory with wrought-iron filigree arches and brass botanical plaques.",
		response_modalities: ["text", "image"],
		generation_config: { thinking_level: "medium" },
		response_format: {
			type: "image",
			aspect_ratio: "16:9",
			mime_type: "image/png",
			image_size: "2K",
		},
	});

	if (!base2k.output_image?.data) {
		throw new Error("Base 2K image generation returned no data.");
	}
	fs.writeFileSync(
		path.join(outDir, "conservatory_2k.png"),
		Buffer.from(base2k.output_image.data, "base64"),
	);

	// Direct upscale to 4K (pass image only, NO text prompt, and OMIT aspect_ratio)
	const upscaled4k = await ai.interactions.create({
		model: MODEL,
		input: [
			{
				type: "image",
				mime_type: "image/png",
				data: base2k.output_image.data,
			},
		],
		generation_config: {
			image_config: { task: "upscale" },
		},
		response_format: {
			type: "image",
			image_size: "4K",
			mime_type: "image/png",
		},
	});

	if (upscaled4k.output_image?.data) {
		const out4k = path.join(outDir, "conservatory_4k.png");
		fs.writeFileSync(out4k, Buffer.from(upscaled4k.output_image.data, "base64"));
		console.log(`Saved ${out4k}`);
	}

	// Direct upscale to 8K from the 2K source (minimum 2K input required for 8K)
	const upscaled8k = await ai.interactions.create({
		model: MODEL,
		input: [
			{
				type: "image",
				mime_type: "image/png",
				data: base2k.output_image.data,
			},
		],
		generation_config: {
			image_config: { task: "upscale" },
		},
		response_format: {
			type: "image",
			image_size: "8K",
			mime_type: "image/png",
		},
	});

	if (upscaled8k.output_image?.data) {
		const out8k = path.join(outDir, "conservatory_8k.png");
		fs.writeFileSync(
			out8k,
			Buffer.from(upscaled8k.output_image.data, "base64"),
		);
		console.log(`Saved ${out8k}`);
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
