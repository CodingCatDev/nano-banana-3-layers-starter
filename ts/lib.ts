import { GoogleGenAI } from "@google/genai";
import * as fs from "node:fs";
import * as path from "node:path";

export const MODEL = "gemini-nano-banana-3";
export const OUTPUT_DIR = path.resolve(process.cwd(), "output");

export function createClient(): GoogleGenAI {
	const apiKey = process.env.GEMINI_API_KEY?.trim();
	if (!apiKey) {
		throw new Error(
			"GEMINI_API_KEY is required. Copy .env.example to .env and export a paid-tier key.",
		);
	}
	return new GoogleGenAI({
		apiKey,
		httpOptions: {
			apiVersion: "v1beta",
			timeout: 300_000,
		},
	});
}

export function ensureOutputDir(): string {
	fs.mkdirSync(OUTPUT_DIR, { recursive: true });
	return OUTPUT_DIR;
}

export function extractOutputs(interaction: {
	steps?: Array<{
		type?: string;
		content?: Array<{
			type?: string;
			mime_type?: string;
			data?: string;
		}>;
	}>;
	output_image?: {
		mime_type?: string;
		data?: string;
	};
}): Array<{ mimeType: string; buffer: Buffer }> {
	const results: Array<{ mimeType: string; buffer: Buffer }> = [];
	for (const step of interaction.steps ?? []) {
		if (step.type !== "model_output") continue;
		for (const item of step.content ?? []) {
			if (item.type === "image" && item.data) {
				results.push({
					mimeType: String(item.mime_type ?? "image/png"),
					buffer: Buffer.from(item.data, "base64"),
				});
			}
		}
	}
	if (results.length === 0 && interaction.output_image?.data) {
		results.push({
			mimeType: String(interaction.output_image.mime_type ?? "image/png"),
			buffer: Buffer.from(interaction.output_image.data, "base64"),
		});
	}
	return results;
}
