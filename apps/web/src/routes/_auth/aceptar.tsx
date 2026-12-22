import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { cn } from "cn";
import { Check } from "lucide-react";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { useSignOut } from "#/hooks/use-sign-out";
import { reloadTo } from "#/lib/auth-client";
import { getAuthErrorMessage } from "#/lib/auth-errors";
import { readError } from "#/lib/read-error";
import { authButton, authTitle } from "#/modules/auth/styles";

/** Antes de seguir: whoever has not accepted the version in force, with a new account or an old one. */
export const Route = createFileRoute("/_auth/aceptar")({
	beforeLoad: async ({ context, search }) => {
		if (!context.isAuthenticated) throw redirect({ to: "/sign-in" });
		const profile = await context.queryClient.query(convexQuery(api.profiles.myProfile, {}));
		if (profile?.termsAccepted) throw redirect({ to: search.redirect ?? "/home" });
	},
	component: AcceptPage,
});

const legalLink = "font-semibold text-primary";

function AcceptPage() {
	const { redirect: to = "/home" } = Route.useSearch();
	const [consent, setConsent] = useState(false);
	const [warn, setWarn] = useState(false);
	const accept = useConvexMutation(api.profiles.acceptTerms);
	const save = useMutation({
		mutationFn: async () => {
			await accept({});
			await reloadTo(to);
		},
	});
	const signOut = useSignOut("current");
	const error = warn
		? "Marca la casilla para continuar."
		: save.isError
			? readError(save.error)
			: signOut.isError
				? getAuthErrorMessage(signOut.error)
				: null;
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				setWarn(!consent);
				if (consent) save.mutate();
			}}
		>
			<h1 className={cn(authTitle, "mb-3")}>Antes de seguir</h1>
			<p className="mb-7 text-sm leading-relaxed text-muted-foreground">
				Quipu trabaja con tus ingresos y gastos. Para eso necesita tu permiso.
			</p>
			<label className="flex min-h-11 cursor-pointer items-start gap-3">
				<span className="relative flex size-6 shrink-0">
					<input
						type="checkbox"
						checked={consent}
						onChange={(event) => {
							setConsent(event.target.checked);
							setWarn(false);
						}}
						className="peer size-6 cursor-pointer appearance-none rounded-[7px] border-2 border-muted-foreground outline-none checked:border-primary checked:bg-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
					/>
					<Check
						aria-hidden="true"
						strokeWidth={2.75}
						className="pointer-events-none absolute inset-1 size-4 text-primary-foreground opacity-0 peer-checked:opacity-100"
					/>
				</span>
				<span className="text-sm leading-relaxed text-foreground">
					Tengo 18+ años, acepto los{" "}
					<a
						href="https://quipu-finance.app/terminos"
						target="_blank"
						rel="noopener noreferrer"
						className={legalLink}
					>
						Términos
					</a>{" "}
					y la{" "}
					<a
						href="https://quipu-finance.app/privacidad"
						target="_blank"
						rel="noopener noreferrer"
						className={legalLink}
					>
						Privacidad
					</a>
					, y autorizo tratar mis datos económicos en Quipu.
				</span>
			</label>
			{error ? (
				<p role="alert" className="mt-2 ml-9 text-[13px] text-warning-foreground">
					{error}
				</p>
			) : null}
			<Button
				type="submit"
				size="xl"
				className={cn(authButton, "mt-6")}
				disabled={save.isPending || signOut.isPending}
				loading={save.isPending}
			>
				Continuar
			</Button>
			<Button
				type="button"
				variant="ghost"
				size="xl"
				className={cn(authButton, "mt-1.5")}
				disabled={save.isPending || signOut.isPending}
				loading={signOut.isPending}
				onClick={() => signOut.mutate()}
			>
				Cerrar sesión
			</Button>
		</form>
	);
}
