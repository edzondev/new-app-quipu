// Ajustes: your money, your account and the legal links. And Sobres, the page it opens.
import { api } from "@quipu/backend/convex/_generated/api";
import { getLimaDate, splitIncome } from "@quipu/backend/shared/format";
import { useAction, useConvex, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { File, Paths } from "expo-file-system";
import * as Haptics from "expo-haptics";
import { type ErrorBoundaryProps, router } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import * as Sharing from "expo-sharing";
import { Uniwind, useUniwind } from "uniwind";
import { BankNoticesSection, forgetEverything } from "@/features/detection";
import { useLockSetting } from "@/features/lock";
import { SELLS_PLUS } from "@/features/plus";
import { authClient } from "@/lib/auth-client";
import { ENVELOPE_CENTS, ENVELOPE_LABELS, type Envelope } from "@/lib/budget";
import { useSave } from "@/lib/form";
import { report } from "@/lib/report";
import { showToast } from "@/lib/toast";
import {
	Avatar,
	Button,
	Chevron,
	Dot,
	EASE_OUT,
	Eyebrow,
	Group,
	GroupRow,
	Heading,
	Help,
	Lead,
	LoadError,
	Loading,
	money,
	RowSub,
	RowValue,
	Sheet,
	SheetActions,
	Split,
	Tap,
	TextButton,
	Title,
	Toast,
	Toggle,
	TopBar,
	useSheet,
} from "@/lib/ui";
import { useOpenCycle } from "@/lib/use-open-cycle";
import { getAuthErrorMessage } from "./sign-in-rules";

export const TERMS_URL = "https://quipu-finance.app/terminos";
export const PRIVACY_URL = "https://quipu-finance.app/privacidad";
const CLAIMS_URL = "https://quipu-finance.app/libro-de-reclamaciones";

/** The error message for closing the session, or "" when it closed. */
export async function signOut() {
	try {
		const { error } = await authClient.signOut();
		if (error) report("cerrar sesión", error);
		return error ? getAuthErrorMessage(error) : "";
	} catch (caught) {
		// The call rejected instead of answering (no network).
		report("cerrar sesión", caught);
		return getAuthErrorMessage(null);
	}
}

/** Writes the history as a CSV file and opens Android's sheet to share it. */
async function shareCsv(csv: string) {
	const file = new File(Paths.cache, `quipu-movimientos-${getLimaDate()}.csv`);
	file.create({ overwrite: true });
	file.write(csv);
	await Sharing.shareAsync(file.uri, { mimeType: "text/csv", dialogTitle: "Exportar mis datos" });
}

/** Exportar mis datos: the server builds the file from the session, never from an id sent from here. */
function useExport() {
	const convex = useConvex();
	const { save, saving, error } = useSave();
	return {
		saving,
		error,
		run: () =>
			save(async () => {
				const csv = await convex.query(api.transactions.exportCsv, {});
				if (!csv) throw new ConvexError("Aún no tienes movimientos para exportar.");
				await shareCsv(csv).catch((caught) => {
					report("exportar", caught);
					throw new ConvexError("No pudimos armar el archivo. Inténtalo otra vez.");
				});
			}),
	};
}

/** The reparto of the open cycle, or undefined while it loads. */
function useSplit() {
	const today = useOpenCycle();
	return useQuery(api.balances.getHome, today ? { today } : "skip")?.split;
}

/**
 * Ajustes: your money, your account and the legal links. Once the session closes or the account is
 * gone, the root layout goes to Bienvenida and this screen is gone.
 */
export function SettingsScreen() {
	const profile = useQuery(api.profiles.myProfile);
	const plus = useQuery(api.plus.status);
	const rules = useQuery(api.rules.list);
	const lock = useLockSetting();
	const exporting = useExport();
	const split = useSplit();
	const dark = useUniwind().theme === "dark";
	const sheet = useSheet<"cycle" | "signOut" | "delete">();
	const name = profile?.name ?? "";
	const plan = profile?.plan;

	return (
		<View className="flex-1 bg-background pt-safe">
			<ScrollView contentContainerClassName="px-6 pt-3.5 pb-9">
				<Title>Ajustes</Title>
				<View className="mt-[18px] mb-1 flex-row items-center gap-3.5">
					<Avatar name={name} large />
					<View className="min-w-0 flex-1">
						<Text className="font-sans-semibold text-[17px] text-foreground" numberOfLines={1}>
							{name}
						</Text>
						<View className="mt-[3px]">
							<RowSub>{profile?.email}</RowSub>
						</View>
					</View>
				</View>

				<View className="mt-6">
					<Eyebrow>Tu dinero</Eyebrow>
				</View>
				<Group>
					{/* A cycle by weeks has no day of the month to choose. */}
					{plan?.cadence === "monthly" ? (
						<GroupRow icon="cycle" name="Ciclo de cobro" onPress={() => sheet.show("cycle")}>
							<View className="flex-row items-center gap-1">
								<RowValue tone="muted">
									{plan.cycleStartDay === "last" ? "Último día" : `Día ${plan.cycleStartDay}`}
								</RowValue>
								<Chevron />
							</View>
						</GroupRow>
					) : null}
					<GroupRow icon="envelope" name="Sobres" onPress={() => router.push("/envelopes")}>
						<View className="flex-row items-center gap-1">
							<RowValue tone="muted">
								{split ? `${split.needs} · ${split.wants} · ${split.savings}` : ""}
							</RowValue>
							<Chevron />
						</View>
					</GroupRow>
					<GroupRow icon="tag" name="Reglas" onPress={() => router.push("/rules")}>
						<View className="flex-row items-center gap-1">
							<RowValue tone="muted">{rules ? String(rules.length) : ""}</RowValue>
							<Chevron />
						</View>
					</GroupRow>
				</Group>

				<BankNoticesSection />

				<View className="mt-6">
					<Eyebrow>Cuenta</Eyebrow>
				</View>
				<Group>
					{/* Only the Android app sells Plus; a Plus paid elsewhere shows everywhere. */}
					{SELLS_PLUS || plus ? (
						<GroupRow icon="spark" name="Quipu Plus" onPress={() => router.push("/plus")}>
							<View className="flex-row items-center gap-1">
								{plus ? <RowValue tone="muted">Activo</RowValue> : null}
								<Chevron />
							</View>
						</GroupRow>
					) : null}
					{/* Without a fingerprint, a face or a screen lock there is nothing to ask for. */}
					<View className={lock.usable === false ? "opacity-50" : undefined}>
						<GroupRow
							icon="finger"
							name="Huella o rostro"
							role="switch"
							selected={lock.on}
							onPress={lock.usable === false ? undefined : () => void lock.toggle()}
						>
							<Toggle on={lock.on} />
						</GroupRow>
					</View>
					<GroupRow
						icon="moon"
						name="Tema oscuro"
						role="switch"
						selected={dark}
						onPress={() => Uniwind.setTheme(dark ? "light" : "dark")}
					>
						<Toggle on={dark} />
					</GroupRow>
					<GroupRow
						icon="export"
						name="Exportar mis datos"
						onPress={exporting.saving ? undefined : exporting.run}
					>
						<RowValue tone="muted">{exporting.saving ? "Preparando…" : "CSV"}</RowValue>
					</GroupRow>
				</Group>
				{lock.usable === false ? (
					<View className="mt-2.5">
						<Help>
							Para usar tu huella o rostro, configura uno o un bloqueo de pantalla en tu teléfono.
						</Help>
					</View>
				) : null}
				{exporting.error ? (
					<View className="mt-2">
						<Help warn>{exporting.error}</Help>
					</View>
				) : null}

				<View className="mt-3.5">
					<Group>
						<GroupRow
							icon="logout"
							name="Cerrar sesión"
							warning
							onPress={() => sheet.show("signOut")}
						/>
						<GroupRow
							icon="trash"
							name="Eliminar cuenta"
							warning
							onPress={() => sheet.show("delete")}
						/>
					</Group>
				</View>

				<View className="mt-3.5 flex-row flex-wrap items-center gap-x-1.5 gap-y-1">
					<Legal label="Términos" onPress={() => void Linking.openURL(TERMS_URL)} />
					<Text className="font-sans text-xs text-muted-foreground">·</Text>
					<Legal label="Privacidad" onPress={() => void Linking.openURL(PRIVACY_URL)} />
					<Text className="font-sans text-xs text-muted-foreground">·</Text>
					<Legal label="Libro de Reclamaciones" onPress={() => void Linking.openURL(CLAIMS_URL)} />
				</View>
			</ScrollView>

			<Toast place="tabs" />

			<Sheet isPresented={sheet.open} onDismiss={sheet.close}>
				{sheet.content === "cycle" ? (
					<PaydaySheet
						key={sheet.key}
						current={typeof plan?.cycleStartDay === "number" ? plan.cycleStartDay : null}
						onClose={sheet.close}
					/>
				) : sheet.content === "signOut" ? (
					<SignOutSheet key={sheet.key} onClose={sheet.close} />
				) : sheet.content === "delete" ? (
					<DeleteAccountSheet key={sheet.key} onClose={sheet.close} />
				) : null}
			</Sheet>
		</View>
	);
}

export function SettingsErrorBoundary({ retry }: ErrorBoundaryProps) {
	return <LoadError message="No pudimos cargar tus ajustes." retry={retry} />;
}

/** Ciclo de cobro: the open cycle ends the day before the new payday. */
function PaydaySheet({ current, onClose }: { current: number | null; onClose: () => void }) {
	const setPayday = useMutation(api.profiles.setPayday);
	const { save, saving, error } = useSave();
	const [picked, setPicked] = useState(current);
	return (
		<View>
			<Heading>¿Qué día cobras?</Heading>
			<Lead>Tu ciclo empieza ese día cada mes.</Lead>
			<View
				className="mt-3.5 gap-1.5"
				accessibilityRole="radiogroup"
				accessibilityLabel="Día de cobro"
			>
				{[0, 7, 14, 21, 28].map((first) => (
					<View key={first} className="-mx-[3px] flex-row">
						{Array.from({ length: 7 }, (_, offset) => first + offset + 1)
							.filter((day) => day <= 31)
							.map((day) => (
								// A seventh each. With flex-1, Android widened the days with two digits and the
								// columns did not line up.
								<View key={day} className="px-[3px]" style={{ width: `${100 / 7}%` }}>
									<Tap
										box={
											day === picked
												? "h-11 items-center justify-center rounded-xl bg-foreground"
												: "h-11 items-center justify-center rounded-xl"
										}
										scale={0.92}
										role="radio"
										selected={day === picked}
										label={`Día ${day}`}
										onPress={() => setPicked(day)}
									>
										<Text
											className={
												day === picked
													? "font-sans text-[15px] text-background tabular-nums"
													: "font-sans text-[15px] text-foreground tabular-nums"
											}
										>
											{day}
										</Text>
									</Tap>
								</View>
							))}
					</View>
				))}
			</View>
			{error ? (
				<View className="mt-2">
					<Help warn>{error}</Help>
				</View>
			) : null}
			<SheetActions>
				<Button
					label="Guardar"
					waiting={saving || picked === null}
					onPress={() => {
						if (picked === null) return;
						void save(async () => {
							await setPayday({ day: picked });
							onClose();
							showToast(`Cobras el día ${picked}`);
						});
					}}
				/>
			</SheetActions>
		</View>
	);
}

/** Asks before closing the session. Nothing is lost, so one tap is enough. */
function SignOutSheet({ onClose }: { onClose: () => void }) {
	const { save, saving, error } = useSave();
	return (
		<View>
			<Heading>¿Cerrar sesión?</Heading>
			<Lead>Tus movimientos quedan guardados. Vuelve a entrar cuando quieras.</Lead>
			{error ? (
				<View className="mt-2">
					<Help warn>{error}</Help>
				</View>
			) : null}
			<SheetActions>
				<Button
					label="Cerrar sesión"
					waiting={saving}
					onPress={() =>
						save(async () => {
							const message = await signOut();
							if (message) throw new ConvexError(message);
						})
					}
				/>
				<TextButton label="Cancelar" onPress={onClose} />
			</SheetActions>
		</View>
	);
}

/** Eliminar cuenta: 2 s of pressing, and everything is gone. */
function DeleteAccountSheet({ onClose }: { onClose: () => void }) {
	const deleteAccount = useAction(api.accountDeletion.deleteAccount);
	const { save, saving, error } = useSave();
	return (
		<View>
			<Heading>¿Eliminar tu cuenta?</Heading>
			<Lead>Se borran tus movimientos, sobres y metas. No se puede deshacer.</Lead>
			{error ? (
				<View className="mt-2">
					<Help warn>{error}</Help>
				</View>
			) : null}
			<View className="mt-7 gap-1">
				<HoldToDelete
					deleting={saving}
					onDone={() =>
						void save(async () => {
							await deleteAccount({});
							showToast("Cuenta eliminada");
							void forgetEverything();
							// The server already ended every session; this forgets the one kept on the phone.
							void signOut();
						})
					}
				/>
				<Text className="mt-2 mb-1.5 text-center font-sans text-[13px] text-muted-foreground">
					Mantén presionado 2 segundos
				</Text>
				<TextButton label="Cancelar" onPress={onClose} />
			</View>
		</View>
	);
}

function Legal({ label, onPress }: { label: string; onPress: () => void }) {
	return (
		<Pressable className="min-h-8 justify-center" accessibilityRole="link" onPress={onPress}>
			<Text className="font-sans text-xs text-muted-foreground">{label}</Text>
		</Pressable>
	);
}

/** q-hold: deleting the account takes 2 s of pressing; letting go earlier undoes the fill. */
function HoldToDelete({ deleting, onDone }: { deleting: boolean; onDone: () => void }) {
	const [width, setWidth] = useState(0);
	const [holding, setHolding] = useState(false);
	const full = holding || deleting;

	useEffect(() => {
		if (!holding) return;
		const timer = setTimeout(() => {
			void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
			// Holding on does not delete again.
			setHolding(false);
			onDone();
		}, 2000);
		return () => clearTimeout(timer);
	}, [holding, onDone]);

	return (
		<Pressable
			className="h-14 items-center justify-center overflow-hidden rounded-full bg-warning-soft"
			accessibilityRole="button"
			accessibilityLabel="Mantén presionado dos segundos para eliminar tu cuenta"
			onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
			disabled={deleting}
			onPressIn={() => setHolding(true)}
			onPressOut={() => setHolding(false)}
		>
			<Text className="font-sans-semibold text-base text-warning-foreground">
				Mantén para eliminar
			</Text>
			<Animated.View
				className="absolute inset-y-0 left-0 overflow-hidden"
				style={{
					width: full ? width : 0,
					transitionProperty: "width",
					transitionDuration: full ? 2000 : 200,
					transitionTimingFunction: full ? "linear" : EASE_OUT,
				}}
			>
				<View
					className="absolute inset-y-0 left-0 items-center justify-center bg-warning-foreground"
					style={{ width }}
				>
					<Text className="font-sans-semibold text-base text-primary-foreground">
						Mantén para eliminar
					</Text>
				</View>
			</Animated.View>
		</Pressable>
	);
}

/** Also when Sobres was opened from a link, with nothing behind it. */
function backToSettings() {
	router.dismissTo("/settings");
}

const SLIDERS: { envelope: "needs" | "wants"; other: "needs" | "wants" }[] = [
	{ envelope: "needs", other: "wants" },
	{ envelope: "wants", other: "needs" },
];

/** Sobres: how each income is split. Ahorro is what Necesidades and Gustos leave. */
export function EnvelopesScreen() {
	const incomeCents = useQuery(api.profiles.myProfile)?.plan?.incomeCents;
	const saved = useSplit();
	const setSplit = useMutation(api.cycles.setSplit);
	const { save, saving, error } = useSave();
	const [edited, setEdited] = useState<Record<Envelope, number> | null>(null);
	const split = edited ?? saved;
	// Not everyone said how much they earn: without it there are only percentages.
	const shares = split && incomeCents ? splitIncome(incomeCents, split) : null;
	return (
		<View className="flex-1 bg-background pt-safe">
			<TopBar onBack={backToSettings} />
			<ScrollView contentContainerClassName="px-6 pt-2 pb-[140px]">
				<Title>Sobres</Title>
				<Lead>
					{incomeCents
						? `Cómo se reparte cada sueldo de ${money(incomeCents)}.`
						: "Cómo se reparte cada sueldo."}
				</Lead>
				{split ? (
					<>
						<View className="mt-[18px] mb-2">
							<Split parts={split} still />
						</View>
						{SLIDERS.map(({ envelope, other }) => (
							<View key={envelope} className="mt-[22px]">
								<View className="flex-row items-baseline justify-between gap-3">
									<View className="flex-row items-center gap-3">
										<Dot envelope={envelope} />
										<Text className="font-sans text-[15px] text-foreground">
											{ENVELOPE_LABELS[envelope]}
										</Text>
									</View>
									<RowValue>{split[envelope]}%</RowValue>
								</View>
								<Slider
									envelope={envelope}
									value={split[envelope]}
									onChange={(value) => {
										const next = { ...split, [envelope]: value };
										if (next.needs + next.wants > 95) next[other] = 95 - value;
										next.savings = 100 - next.needs - next.wants;
										setEdited(next);
									}}
								/>
								{shares ? (
									<RowSub>{money(shares[ENVELOPE_CENTS[envelope]])} por ciclo</RowSub>
								) : null}
							</View>
						))}
						<View className="mt-[22px]">
							<View className="flex-row items-baseline justify-between gap-3">
								<View className="flex-row items-center gap-3">
									<Dot envelope="savings" />
									<Text className="font-sans text-[15px] text-foreground">Ahorro</Text>
								</View>
								<RowValue>{split.savings}%</RowValue>
							</View>
							{shares ? (
								<View className="mt-1.5">
									<RowSub>Lo que queda: {money(shares.savingsCents)} por ciclo</RowSub>
								</View>
							) : null}
						</View>
					</>
				) : (
					<Loading />
				)}
			</ScrollView>
			{split ? (
				<View className="absolute inset-x-6 bottom-safe-or-[34px] gap-2">
					{error ? <Help warn>{error}</Help> : null}
					<Button
						label="Guardar"
						waiting={saving}
						onPress={() =>
							save(async () => {
								const { needs, wants, savings } = split;
								await setSplit({ split: { needs, wants, savings } });
								backToSettings();
								showToast("Sobres actualizados");
							})
						}
					/>
				</View>
			) : null}
		</View>
	);
}

export function EnvelopesErrorBoundary({ retry }: ErrorBoundaryProps) {
	return <LoadError message="No pudimos cargar tus sobres." retry={retry} />;
}

const SLIDER_FILL = {
	needs: "h-full rounded-full bg-envelope-needs",
	wants: "h-full rounded-full bg-envelope-wants",
};

/** q-sl: a percentage from 0 to 95 in steps of 5. Drag or touch anywhere on the bar. */
function Slider({
	envelope,
	value,
	onChange,
}: {
	envelope: "needs" | "wants";
	value: number;
	onChange: (value: number) => void;
}) {
	const [width, setWidth] = useState(0);
	function pick(x: number) {
		if (!width) return;
		const next = Math.round((Math.max(0, Math.min(1, x / width)) * 95) / 5) * 5;
		if (next !== value) onChange(next);
	}
	return (
		<View
			className="h-[30px] justify-center"
			accessibilityRole="adjustable"
			accessibilityLabel={`${ENVELOPE_LABELS[envelope]}, porcentaje`}
			accessibilityValue={{ min: 0, max: 95, now: value }}
			accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
			onAccessibilityAction={(event) =>
				onChange(
					Math.max(
						0,
						Math.min(95, value + (event.nativeEvent.actionName === "increment" ? 5 : -5)),
					),
				)
			}
			onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
			onStartShouldSetResponder={() => true}
			onMoveShouldSetResponder={() => true}
			onResponderTerminationRequest={() => false}
			onResponderGrant={(event) => pick(event.nativeEvent.locationX)}
			onResponderMove={(event) => pick(event.nativeEvent.locationX)}
		>
			<View className="h-1.5 overflow-hidden rounded-full bg-muted" pointerEvents="none">
				<View
					className={SLIDER_FILL[envelope]}
					style={{ transformOrigin: "left", transform: [{ scaleX: value / 100 }] }}
				/>
			</View>
			<View
				className="absolute top-[3px] -ml-3 size-6 rounded-full border border-hairline bg-popover lift-knob"
				style={{ left: `${(value / 95) * 100}%` }}
				pointerEvents="none"
			/>
		</View>
	);
}
