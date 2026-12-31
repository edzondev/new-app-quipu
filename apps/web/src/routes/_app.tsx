import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { getLimaDate } from "@quipu/backend/shared/format";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppBar } from "#/components/app-bar";
import { ensureOpenCycle } from "#/lib/ensure-open-cycle";
import { RegisterProvider } from "#/modules/register/register-dialog";

export const Route = createFileRoute("/_app")({
	ssr: false,
	beforeLoad: async ({ context, location }) => {
		if (!context.isAuthenticated) throw redirect({ to: "/sign-in" });
		const profile = await context.queryClient.query(convexQuery(api.profiles.myProfile, {}));
		if (!profile?.termsAccepted)
			throw redirect({ to: "/aceptar", search: { redirect: location.href } });
		if (!profile.plan) throw redirect({ to: "/onboarding" });
		const today = getLimaDate();
		await ensureOpenCycle(context.queryClient, context.convexQueryClient, today);
		return { today };
	},
	component: AppLayout,
});

function AppLayout() {
	return (
		<RegisterProvider>
			<div className="min-h-svh bg-background text-foreground">
				<AppBar />
				<main className="mx-auto w-full max-w-280 px-6 py-9">
					<Outlet />
				</main>
			</div>
		</RegisterProvider>
	);
}
