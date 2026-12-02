/**
 * Renders the quipu scene into public/landing/quipu: transparent layers and posters in AVIF and
 * WebP, a PNG fallback for the posters and a square crop of each poster for phones.
 * Needs ffmpeg on the PATH. From apps/web:
 *
 *   node scripts/quipu-scene/render.ts                  every image
 *   node scripts/quipu-scene/render.ts --preview <dir>  only the posters on Papel, to look at them
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { buildScene, HEIGHT, type Layer, type Variant, WIDTH } from "./scene.ts";

const OUT = fileURLToPath(new URL("../../public/landing/quipu/", import.meta.url));
const VARIANTS: Variant[] = ["morning", "sunset"];
const LAYERS: Layer[] = ["poster", "back", "shadows", "front"];
/** The shadows are blurred: a small file scaled up looks the same. */
const WIDTHS: Record<Layer, number[]> = {
	poster: [1280, 1920, 2560],
	back: [1600, 2560],
	shadows: [1280],
	front: [1600, 2560],
};
/** The three middle groups, cut in the gaps between groups, for screens narrower than 640 px. */
const PHONE = { crop: "crop=1418:1300:571:140", widths: [720, 1080] };
/** What the landing paints behind each variant, only to look at the previews. */
const PREVIEW_BACKGROUND: Record<Variant, string> = {
	morning: "#faf7f1",
	sunset: "linear-gradient(#faf7f1, color-mix(in srgb, #faf7f1 80%, #be6438))",
};

function ffmpeg(args: string[]) {
	execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args]);
}

function encode(source: string, name: string, filter: string) {
	const out = join(OUT, name);
	ffmpeg([
		"-i",
		source,
		"-vf",
		filter,
		"-c:v",
		"libwebp",
		"-pix_fmt",
		"yuva420p",
		"-quality",
		"74",
		"-compression_level",
		"6",
		`${out}.webp`,
	]);
	ffmpeg([
		"-i",
		source,
		"-filter_complex",
		`[0:v]${filter},format=yuva420p,split=2[rgb][a];[rgb]format=yuv420p[color];[a]alphaextract[alpha]`,
		"-map",
		"[color]",
		"-map",
		"[alpha]",
		"-c:v",
		"libaom-av1",
		"-still-picture",
		"1",
		"-cpu-used",
		"3",
		"-crf:v:0",
		"32",
		"-crf:v:1",
		"22",
		`${out}.avif`,
	]);
}

async function main() {
	const previewAt = process.argv.indexOf("--preview");
	const preview = previewAt === -1 ? null : resolve(process.argv[previewAt + 1] ?? ".");
	const work = mkdtempSync(join(tmpdir(), "quipu-scene-"));
	mkdirSync(preview ?? OUT, { recursive: true });

	const browser = await chromium.launch();
	const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
	try {
		for (const variant of VARIANTS) {
			for (const layer of preview ? (["poster"] as const) : LAYERS) {
				const background = preview ? PREVIEW_BACKGROUND[variant] : "transparent";
				await page.setContent(
					`<!doctype html><body style="margin:0;background:${background}">${buildScene(variant, layer)}</body>`,
				);
				const source = join(work, `${variant}-${layer}.png`);
				await page.screenshot({ path: source, omitBackground: !preview });
				if (preview) {
					ffmpeg(["-i", source, "-vf", "scale=1600:-1", join(preview, `${variant}.png`)]);
					ffmpeg([
						"-i",
						source,
						"-vf",
						"crop=1000:700:780:180",
						join(preview, `${variant}-detail.png`),
					]);
					continue;
				}
				for (const width of WIDTHS[layer]) {
					encode(source, `${variant}-${layer}-${width}`, `scale=${width}:-1`);
				}
				if (layer === "poster") {
					ffmpeg(["-i", source, "-vf", "scale=1280:-1", join(OUT, `${variant}-poster-1280.png`)]);
					for (const width of PHONE.widths) {
						encode(source, `${variant}-phone-${width}`, `${PHONE.crop},scale=${width}:-1`);
					}
				}
				console.log(`${variant} ${layer}`);
			}
		}
	} finally {
		await browser.close();
		rmSync(work, { recursive: true, force: true });
	}
}

await main();
