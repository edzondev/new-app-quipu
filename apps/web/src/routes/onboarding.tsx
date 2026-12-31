import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { MAX_AMOUNT_CENTS, OVER_MAX_AMOUNT } from "@quipu/backend/shared/messages";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { readError } from "#/lib/read-error";
import { parseCents } from "#/lib/budget";
import { safeRedirect } from "#/lib/safe-redirect";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { QuipuHeader } from "#/components/quipu-header";
import { Input } from "#/components/ui/input";

import * as z from "zod/mini";

const NAME_MAX = 40;

/** The name asked in onboarding. The web form and the server check the same rule. */
const nameSchema = z
	.string()
	.check(
		z.trim(),
		z.minLength(1, "Escribe tu nombre."),
		z.maxLength(NAME_MAX, `Máximo ${NAME_MAX} caracteres.`),
	);

export const Route = createFileRoute("/onboarding")({
	ssr: false,
	validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
		redirect: safeRedirect(search.redirect),
	}),
	beforeLoad: async ({ context, search }) => {
		if (!context.isAuthenticated) throw redirect({ to: "/sign-in" });
		const profile = await context.queryClient.query(convexQuery(api.profiles.myProfile, {}));
		if (!profile?.termsAccepted) throw redirect({ to: "/aceptar" });
		if (profile.plan) throw redirect({ to: search.redirect ?? "/home" });
		// An account made before the name moved here already has one.
		return { profileName: profile.name };
	},
	component: OnboardingPage,
});

function OnboardingPage() {
	const { profileName } = Route.useRouteContext();
	const { redirect: to } = Route.useSearch();
	const navigate = useNavigate();
	const [name, setName] = useState(profileName);
	const [income, setIncome] = useState("");
	const [today, setToday] = useState("");
	const [first, setFirst] = useState(true);
	const [error, setError] = useState("");
	const complete = useConvexMutation(api.profiles.completeOnboarding);
	const save = useMutation({
		mutationFn: async (todayCents: number) => {
			const incomeCents = parseCents(income);
			await complete({
				name,
				cadence: "monthly",
				cycleStartDay: 1,
				...(incomeCents ? { incomeCents } : {}),
				todayCents,
				split: { needs: 50, wants: 30, savings: 20 },
			});
			await navigate({ to: to ?? "/home", replace: true });
		},
	});
	const title = first ? "¿Cuánto ganas?" : "¿Cuánto tienes hoy?";
	return (
		<>
			<QuipuHeader />
			<form
				className="mx-auto grid max-w-md gap-5 px-6 py-12"
				onSubmit={(event) => {
					event.preventDefault();
					setError("");
					const result = nameSchema.safeParse(name);
					if (!result.success) {
						setError(result.error.issues[0]?.message ?? "Escribe tu nombre.");
						return;
					}
					const amount = parseCents(first ? income : today);
					if (amount === null) {
						setError("Revisa el monto.");
						return;
					}
					if (amount > MAX_AMOUNT_CENTS) {
						setError(OVER_MAX_AMOUNT);
						return;
					}
					if (first) setFirst(false);
					else save.mutate(amount);
				}}
			>
				<p>{first ? 1 : 2} DE 2</p>
				{first && (
					<label>
						Tu nombre
						<Input
							aria-label="Tu nombre"
							maxLength={NAME_MAX}
							value={name}
							onChange={(e) => setName(e.target.value)}
						/>
					</label>
				)}
				<h1 className="font-heading text-3xl">{title}</h1>
				<p>{first ? "Por ciclo de cobro." : "Lo que tienes ahora, sumando efectivo y cuentas."}</p>
				<Input
					aria-label={title}
					inputMode="decimal"
					value={first ? income : today}
					onChange={(e) => (first ? setIncome : setToday)(e.target.value)}
				/>
				{(error || save.isError) && (
					<p role="alert" className="text-warning-foreground">
						{error || readError(save.error)}
					</p>
				)}
				<Button type="submit" loading={save.isPending}>
					{first ? "Continuar" : "Empezar"}
				</Button>
				{!first && (
					<Button
						type="button"
						variant="ghost"
						onClick={() => {
							setFirst(true);
							setError("");
						}}
					>
						Volver
					</Button>
				)}
			</form>
		</>
	);
}
