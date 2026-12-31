import { existsSync } from "node:fs";
import { copyFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import babel from "@rolldown/plugin-babel";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { staticAssetHeadersFile } from "./src/lib/security-headers.ts";
import { PRERENDER_PATHS, STATIC_APP_SHELL_PATHS } from "./src/lib/worker-paths.ts";

const SPA_MASK_PATH = "/onboarding";

function findClientAssetsDir(root: string) {
	const candidates = [
		path.join(root, ".cloudflare/output/v1/workers/default/assets"),
		path.join(root, "dist/client"),
		path.join(root, "dist"),
	];
	return candidates.find((dir) => existsSync(path.join(dir, "favicon.ico")));
}

async function writeStaticAppShells() {
	const assetsDir = findClientAssetsDir(import.meta.dirname);
	if (!assetsDir) return;
	const shell = path.join(assetsDir, "_shell.html");
	if (!existsSync(shell)) return;
	for (const route of STATIC_APP_SHELL_PATHS) {
		await copyFile(shell, path.join(assetsDir, `${route.slice(1)}.html`));
	}
}

/** After prerender: security headers on static HTML, and a shell for client-only app routes. */
function quipuStaticAssets(): Plugin {
	return {
		name: "quipu-static-assets",
		apply: "build",
		enforce: "post",
		async closeBundle() {
			const assetsDir = findClientAssetsDir(import.meta.dirname);
			if (!assetsDir) return;
			const convexUrl = process.env.VITE_CONVEX_URL;
			if (!convexUrl) throw new Error("Falta VITE_CONVEX_URL");
			await writeFile(path.join(assetsDir, "_headers"), staticAssetHeadersFile(convexUrl));
		},
	};
}

const config = defineConfig({
	resolve: { tsconfigPaths: true },
	ssr: { noExternal: ["@convex-dev/better-auth"] },
	// Cloudflare SSR can resolve two React copies; force one via deps_ssr.
	// https://github.com/TanStack/router/issues/7119
	environments: {
		ssr: {
			build: { sourcemap: false },
			optimizeDeps: {
				include: [
					"react",
					"react-dom",
					"react-dom/server",
					"react/jsx-runtime",
					"react/jsx-dev-runtime",
					"react/compiler-runtime",
					// Base UI is excluded below, so its CJS dependency must be pre-bundled or workerd fails with "module is not defined".
					"@base-ui/react > use-sync-external-store/shim",
					"@base-ui/react > use-sync-external-store/shim/with-selector",
				],
				exclude: ["@base-ui/react", "@base-ui/react/merge-props", "@base-ui/react/use-render"],
			},
		},
	},
	plugins: [
		devtools(),
		cloudflare({ viteEnvironment: { name: "ssr" } }),
		tailwindcss(),
		tanstackStart({
			spa: {
				enabled: true,
				maskPath: SPA_MASK_PATH,
				prerender: {
					outputPath: "/_shell",
					crawlLinks: false,
				},
			},
			prerender: {
				enabled: true,
				crawlLinks: false,
				autoSubfolderIndex: false,
				failOnError: true,
				filter: ({ path: pagePath }) =>
					PRERENDER_PATHS.has(pagePath) || pagePath === SPA_MASK_PATH,
				onSuccess: async () => {
					await writeStaticAppShells();
				},
			},
		}),
		viteReact(),
		babel({ presets: [reactCompilerPreset()] }),
		quipuStaticAssets(),
	],
});

export default config;
