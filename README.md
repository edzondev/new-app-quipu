<p align="center">
  <img src="apps/web/public/favicon.svg" width="104" alt="Quipu" />
</p>

<h1 align="center">Quipu</h1>

<p align="center">
  <strong>How much can I spend today?</strong><br>
  Split your income into three envelopes and keep your savings out of the daily budget.
</p>

<p align="center">
  <a href="https://quipu-finance.app/">Open Quipu</a> ·
  <a href="#local-development">Local development</a> ·
  <a href="README.es.md">Leer en español</a>
</p>

<p align="center">
  <img src="demo.svg" width="1000" alt="Example with ten days left and no spending yet today. Only the first two envelopes count." /><br>
  <sub>Example with ten days left and no spending yet today. Only the first two envelopes count.</sub>
</p>

You have S/ 1,000 and ten days until payday. Put S/ 500 into needs, S/ 300 into wants and S/ 200 into savings. That leaves S/ 800 for ten days, or **S/ 80 today**. Spend S/ 18 on lunch and the figure drops to **S/ 62**. The S/ 200 stays put.

## How it works

- Choose how much of each income goes into each envelope. The 50/30/20 split above is one example.
- Record an expense and check your remaining daily budget on the web or your phone. The [calculation](packages/backend/convex/cycles.ts) counts today in the remaining days and rounds down to the cent.
- On mobile, type or dictate a purchase in Spanish. The phone turns speech into text. [Quipu interprets it](packages/backend/convex/interpreter.ts) and waits for your confirmation before saving.
- [Search by meaning](packages/backend/convex/embeddings.ts) to find a transaction. Balances and totals use the recorded amounts.

## Local development

Use Node.js 24 or later and pnpm 12.29.0.

```sh
git clone https://github.com/edzondev/quipu.git
cd quipu
pnpm install --frozen-lockfile
```

1. Set up a development deployment of [Convex](https://docs.convex.dev/) for [the backend](packages/backend). Its [environment schema](packages/backend/convex/convex.config.ts) lists required settings for authentication, email, Polar, RevenueCat and OpenAI. Use `SITE_URL=http://localhost:3000` and `POLAR_SERVER=sandbox` for local development. Keep service secrets in Convex.
2. In `apps/web/.env.local`, set `VITE_CONVEX_URL` to the deployment’s `.convex.cloud` URL and `VITE_CONVEX_SITE_URL` to its `.convex.site` URL.
3. For Expo, use the same two URLs in `apps/mobile/.env.local` as `EXPO_PUBLIC_CONVEX_URL` and `EXPO_PUBLIC_CONVEX_SITE_URL`. See the [mobile guide](apps/mobile/README.md) for device tests.

```sh
pnpm dev
```

Open [the web app](http://localhost:3000). To start just one client with an existing backend, run `pnpm --filter web dev` or `pnpm --filter mobile dev`.

## Checks

For a local build, export `VITE_SITE_URL=http://localhost:3000`, `VITE_CONVEX_URL` and `VITE_CONVEX_SITE_URL` in the shell. Use `TURBO_ENV_MODE=loose` in an isolated development environment so Turbo passes those values to Vite. The [build plugin](apps/web/vite.config.ts) reads the Convex URL directly from the process.

```sh
pnpm run lint
pnpm --filter web run generate-routes
pnpm run typecheck
pnpm test
pnpm run build
```

See [AGENTS.md](AGENTS.md) before contributing. Merging to `master` deploys to development. Version tags deploy to production.
