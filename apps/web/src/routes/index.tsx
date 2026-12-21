import { createFileRoute, redirect } from "@tanstack/react-router";
import { LANDING_THEME_SCRIPT } from "#/modules/landing/landing";
import landingCss from "#/modules/landing/landing.css?url";
import { LandingPage } from "#/modules/landing/landing-page";

export const Route = createFileRoute("/")({
	beforeLoad: ({ context }) => {
		if (context.isAuthenticated) throw redirect({ to: "/home" });
	},
	head: () => ({
		links: [{ rel: "stylesheet", href: landingCss }],
		scripts: [{ children: LANDING_THEME_SCRIPT }],
	}),
	component: LandingPage,
});
