Welcome to your new TanStack Start app!

# Getting Started

To run this application:

```bash
pnpm install
pnpm dev
```

# Building For Production

To build this application for production:

```bash
pnpm build:prod
```

## Styling

This project uses [Tailwind CSS](https://tailwindcss.com/) for styling.

### Removing Tailwind CSS

If you prefer not to use Tailwind CSS:

1. Remove the demo pages in `src/routes/demo/`
2. Replace the Tailwind import in `src/styles.css` with your own styles
3. Remove `tailwindcss()` from the plugins array in `vite.config.ts`
4. Remove `@tailwindcss/vite` and `tailwindcss` from `package.json`

## Tests e2e

`pnpm --filter web run test:e2e` abre la web en `http://localhost:3000` y la recorre con [e2e](https://e2e.com). Usa el servidor que ya esté en ese puerto o arranca `pnpm dev`. Contra la versión compilada (`pnpm build` y `pnpm preview --port 3000`) corre más rápido.

- Cada test crea su propia cuenta. El deployment de Convex de `packages/backend/.env.local`, el mismo de `VITE_CONVEX_URL`, necesita `OTP_DELIVERY=log` y `SITE_URL=http://localhost:3000`: el código sale en `convex logs`.
- `principal.e2e.ts` usa tu suscripción de ChatGPT, como en móvil: `pnpm --filter web exec e2e login openai`, una sola vez. Los demás no usan modelo: `pnpm --filter web run test:e2e --exclude-tag agente`.
- Un solo test: `pnpm --filter web run test:e2e tests/registrar.e2e.ts:13`.

## Deploy to Cloudflare Workers

Worker settings live in `cloudflare.config.ts`. Run `pnpm build:develop` or `pnpm build:prod`, then check the same build with `pnpm exec cf deploy --prebuilt --dry-run --mode <mode>`. CI builds inside Convex so Vite receives the deployment URL.

## Routing

This project uses [TanStack Router](https://tanstack.com/router) with file-based routing. Routes are managed as files in `src/routes`.

### Adding A Route

To add a new route to your application just add a new file in the `./src/routes` directory.

TanStack will automatically generate the content of the route file for you.

Now that you have two routes you can use a `Link` component to navigate between them.

### Adding Links

To use SPA (Single Page Application) navigation you will need to import the `Link` component from `@tanstack/react-router`.

```tsx
import { Link } from "@tanstack/react-router";
```

Then anywhere in your JSX you can use it like so:

```tsx
<Link to="/about">About</Link>
```

This will create a link that will navigate to the `/about` route.

More information on the `Link` component can be found in the [Link documentation](https://tanstack.com/router/v1/docs/framework/react/api/router/linkComponent).

### Using A Layout

In the File Based Routing setup the layout is located in `src/routes/__root.tsx`. Anything you add to the root route will appear in all the routes. The route content will appear in the JSX where you render `{children}` in the `shellComponent`.

Here is an example layout that includes a header:

```tsx
import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router";

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ title: "My App" },
		],
	}),
	shellComponent: ({ children }) => (
		<html lang="en">
			<head>
				<HeadContent />
			</head>
			<body>
				<header>
					<nav>
						<Link to="/">Home</Link>
						<Link to="/about">About</Link>
					</nav>
				</header>
				{children}
				<Scripts />
			</body>
		</html>
	),
});
```

More information on layouts can be found in the [Layouts documentation](https://tanstack.com/router/latest/docs/framework/react/guide/routing-concepts#layouts).

## Server Functions

TanStack Start provides server functions that allow you to write server-side code that seamlessly integrates with your client components.

```tsx
import { createServerFn } from "@tanstack/react-start";

const getServerTime = createServerFn({
	method: "GET",
}).handler(async () => {
	return new Date().toISOString();
});

// Use in a component
function MyComponent() {
	const [time, setTime] = useState("");

	useEffect(() => {
		getServerTime().then(setTime);
	}, []);

	return <div>Server time: {time}</div>;
}
```

## API Routes

You can create API routes by using the `server` property in your route definitions:

```tsx
import { createFileRoute } from "@tanstack/react-router";
import { json } from "@tanstack/react-start";

export const Route = createFileRoute("/api/hello")({
	server: {
		handlers: {
			GET: () => json({ message: "Hello, World!" }),
		},
	},
});
```

## Data Fetching

There are multiple ways to fetch data in your application. You can use TanStack Query to fetch data from a server. But you can also use the `loader` functionality built into TanStack Router to load the data for a route before it's rendered.

For example:

```tsx
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/people")({
	loader: async () => {
		const response = await fetch("https://swapi.dev/api/people");
		return response.json();
	},
	component: PeopleComponent,
});

function PeopleComponent() {
	const data = Route.useLoaderData();
	return (
		<ul>
			{data.results.map((person) => (
				<li key={person.name}>{person.name}</li>
			))}
		</ul>
	);
}
```

Loaders simplify your data fetching logic dramatically. Check out more information in the [Loader documentation](https://tanstack.com/router/latest/docs/framework/react/guide/data-loading#loader-parameters).

# Learn More

You can learn more about all of the offerings from TanStack in the [TanStack documentation](https://tanstack.com).

For TanStack Start specific documentation, visit [TanStack Start](https://tanstack.com/start).
