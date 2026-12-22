import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "@tanstack/react-query";
import { ACTION } from "#/lib/typography";
import { passkeysQuery } from "../auth-queries";
import { DeleteAccountDialog } from "./delete-account-dialog";
import { SecurityDialog } from "./security-dialog";
import { SettingsGroup, SettingsRow } from "./settings-row";
import { useSignOut } from "#/hooks/use-sign-out";
import { getAuthErrorMessage } from "#/lib/auth-errors";
import { Button } from "#/components/ui/button";

function describePasskeys(count: number | undefined) {
	if (count === undefined) return "Llaves de acceso y sesiones activas";
	if (count === 0) return "Sin llaves de acceso";
	return count === 1 ? "1 llave" : `${count} llaves`;
}

export function SettingsPage() {
	const passkeys = useQuery(passkeysQuery);
	const plus = useQuery(convexQuery(api.plus.status, {})).data;
	const signOut = useSignOut("current");
	return (
		<div className="max-w-2xl">
			<header>
				<h1 className="font-heading text-[34px] leading-[1.1] font-normal tracking-[-0.01em]">
					Ajustes
				</h1>
				<p className="mt-1.5 text-sm leading-normal text-muted-foreground">Tu cuenta, sin ruido.</p>
			</header>

			<SettingsGroup title="Cuenta">
				<SettingsRow title="Llaves y sesiones" action={<SecurityDialog />}>
					<p>{describePasskeys(passkeys.data?.length)}</p>
				</SettingsRow>
				{/* Plus bought in the Android app is managed where it is billed: Google Play. */}
				{plus ? (
					<SettingsRow
						title="Quipu Plus"
						action={
							plus.source === "play" ? (
								<a
									href={plus.manageUrl}
									target="_blank"
									rel="noopener noreferrer"
									className={ACTION}
								>
									Administrar en Google Play ↗
								</a>
							) : null
						}
					>
						<p>Activo</p>
					</SettingsRow>
				) : null}
			</SettingsGroup>

			<SettingsGroup title="Legal">
				<SettingsRow
					title="Política de privacidad"
					action={
						<a
							href="https://quipu-finance.app/privacidad"
							target="_blank"
							rel="noopener noreferrer"
							className={ACTION}
						>
							Abrir ↗
						</a>
					}
				/>
				<SettingsRow
					title="Libro de Reclamaciones"
					action={
						<a
							href="https://quipu-finance.app/libro-de-reclamaciones"
							target="_blank"
							rel="noopener noreferrer"
							className={ACTION}
						>
							Abrir ↗
						</a>
					}
				/>
			</SettingsGroup>

			<div className="mt-8 flex flex-wrap items-center gap-5">
				<Button onClick={() => signOut.mutate()} loading={signOut.isPending}>
					Cerrar sesión
				</Button>
				{signOut.isError && (
					<p role="alert" className="text-warning-foreground">
						{getAuthErrorMessage(signOut.error)}
					</p>
				)}
				<DeleteAccountDialog />
			</div>
		</div>
	);
}
