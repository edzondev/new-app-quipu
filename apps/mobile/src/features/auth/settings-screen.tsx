// Ajustes and the pages it opens: Sobres, Avisos, Quipu Plus and the two steps of the bank notices.
// With test data: nothing leaves the phone.
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { Uniwind, useUniwind } from "uniwind";
import { ENVELOPE_LABELS, type Envelope } from "@/lib/budget";
import {
	addMovements,
	type Alert,
	type Bank,
	removeMovements,
	setDemo,
	showToast,
	signOut,
	useDemo,
	splitCents,
} from "@/lib/demo";
import { Icon } from "@/lib/icons";
import {
	Amount,
	Avatar,
	Button,
	CheckBox,
	Chevron,
	Dot,
	EASE_OUT,
	EnvelopePicker,
	Eyebrow,
	Group,
	GroupRow,
	Heading,
	Help,
	Lead,
	money,
	Pill,
	Radio,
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
import { BankArt, PlusArt } from "./art";

const PRIVACY_URL = "https://quipu-finance.app/privacidad";

/** Ajustes: your money, what runs on its own, your account and the legal links. */
export function SettingsScreen() {
	const demo = useDemo();
	const dark = useUniwind().theme === "dark";
	const sheet = useSheet<"cycle" | "delete" | "bank">();
	const showSheet = sheet.show;
	const [payday, setPayday] = useState(demo.payday);
	const savings = 100 - demo.split.needs - demo.split.wants;

	// The bank notice the prototype simulates a moment after choosing the banks.
	useEffect(() => {
		if (!demo.bankNotice) return;
		const timer = setTimeout(() => {
			setDemo({ bankNotice: false });
			showSheet("bank");
		}, 1400);
		return () => clearTimeout(timer);
	}, [demo.bankNotice, showSheet]);

	return (
		<View className="flex-1 bg-background pt-safe">
			<ScrollView contentContainerClassName="px-6 pt-3.5 pb-9">
				<Title>Ajustes</Title>
				<View className="mt-[18px] mb-1 flex-row items-center gap-3.5">
					<Avatar name={demo.name} large />
					<View className="min-w-0 flex-1">
						<Text className="font-sans-semibold text-[17px] text-foreground" numberOfLines={1}>
							{demo.name}
						</Text>
						<View className="mt-[3px]">
							<RowSub>{demo.email}</RowSub>
						</View>
					</View>
				</View>

				<View className="mt-6">
					<Eyebrow>Tu dinero</Eyebrow>
				</View>
				<Group>
					<GroupRow
						icon="cycle"
						name="Ciclo de cobro"
						onPress={() => {
							setPayday(demo.payday);
							sheet.show("cycle");
						}}
					>
						<View className="flex-row items-center gap-1">
							<RowValue tone="muted">Día {demo.payday}</RowValue>
							<Chevron />
						</View>
					</GroupRow>
					<GroupRow icon="envelope" name="Sobres" onPress={() => router.push("/envelopes")}>
						<View className="flex-row items-center gap-1">
							<RowValue tone="muted">
								{demo.split.needs} · {demo.split.wants} · {savings}
							</RowValue>
							<Chevron />
						</View>
					</GroupRow>
				</Group>

				<View className="mt-6">
					<Eyebrow>Automático</Eyebrow>
				</View>
				<Group>
					<GroupRow icon="bank" name="Avisos del banco" onPress={() => router.push("/bank")}>
						<View className="flex-row items-center gap-1">
							<Pill label="Android" tone="info" />
							<Chevron />
						</View>
					</GroupRow>
					<GroupRow icon="bell" name="Avisos" onPress={() => router.push("/alerts")}>
						<View className="flex-row items-center gap-1">
							<Pill label="Plus" tone="new" />
							<Chevron />
						</View>
					</GroupRow>
				</Group>

				<View className="mt-6">
					<Eyebrow>Cuenta</Eyebrow>
				</View>
				<Group>
					<GroupRow icon="spark" name="Quipu Plus" onPress={() => router.push("/plus")}>
						<View className="flex-row items-center gap-1">
							{demo.plus ? <RowValue tone="muted">Activo</RowValue> : null}
							<Chevron />
						</View>
					</GroupRow>
					<GroupRow
						icon="fingerprint"
						name="Huella o rostro"
						role="switch"
						selected={demo.biometrics}
						onPress={() => setDemo({ biometrics: !demo.biometrics })}
					>
						<Toggle on={demo.biometrics} />
					</GroupRow>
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
						onPress={() => showToast(`Te enviamos tus datos a ${demo.email}`)}
					>
						<RowValue tone="muted">CSV</RowValue>
					</GroupRow>
				</Group>

				<View className="mt-3.5">
					<Group>
						<GroupRow icon="logout" name="Cerrar sesión" warning onPress={() => signOut()} />
						<GroupRow
							icon="trash"
							name="Eliminar cuenta"
							warning
							onPress={() => sheet.show("delete")}
						/>
					</Group>
				</View>

				<View className="mt-3.5 flex-row flex-wrap items-center gap-x-1.5 gap-y-1">
					<Legal label="Términos" />
					<Text className="font-sans text-xs text-muted-foreground">·</Text>
					<Legal label="Privacidad" onPress={() => void Linking.openURL(PRIVACY_URL)} />
					<Text className="font-sans text-xs text-muted-foreground">·</Text>
					<Legal label="Libro de Reclamaciones" />
				</View>
			</ScrollView>

			<Toast place="tabs" />

			<Sheet isPresented={sheet.open} onDismiss={sheet.close} tall={sheet.content === "bank"}>
				{sheet.content === "cycle" ? (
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
														day === payday
															? "h-11 items-center justify-center rounded-xl bg-foreground"
															: "h-11 items-center justify-center rounded-xl"
													}
													scale={0.92}
													role="radio"
													selected={day === payday}
													label={`Día ${day}`}
													onPress={() => setPayday(day)}
												>
													<Text
														className={
															day === payday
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
						<SheetActions>
							<Button
								label="Guardar"
								onPress={() => {
									setDemo({ payday });
									sheet.close();
									showToast(`Cobras el día ${payday}`);
								}}
							/>
						</SheetActions>
					</View>
				) : sheet.content === "delete" ? (
					<View>
						<Heading>¿Eliminar tu cuenta?</Heading>
						<Lead>Se borran tus movimientos, sobres y metas. No se puede deshacer.</Lead>
						<View className="mt-7 gap-1">
							<HoldToDelete
								onDone={() => {
									sheet.close();
									signOut("Cuenta eliminada");
								}}
							/>
							<Text className="mt-2 mb-1.5 text-center font-sans text-[13px] text-muted-foreground">
								Mantén presionado 2 segundos
							</Text>
							<TextButton label="Cancelar" onPress={sheet.close} />
						</View>
					</View>
				) : sheet.content === "bank" ? (
					<BankExpense onClose={sheet.close} />
				) : null}
			</Sheet>
		</View>
	);
}

function Legal({ label, onPress }: { label: string; onPress?: () => void }) {
	return (
		<Pressable className="min-h-8 justify-center" accessibilityRole="link" onPress={onPress}>
			<Text className="font-sans text-xs text-muted-foreground">{label}</Text>
		</Pressable>
	);
}

/** q-hold: deleting the account takes 2 s of pressing; letting go earlier undoes the fill. */
function HoldToDelete({ onDone }: { onDone: () => void }) {
	const [width, setWidth] = useState(0);
	const [holding, setHolding] = useState(false);

	useEffect(() => {
		if (!holding) return;
		const timer = setTimeout(() => {
			void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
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
			onPressIn={() => setHolding(true)}
			onPressOut={() => setHolding(false)}
		>
			<Text className="font-sans-semibold text-base text-warning-foreground">
				Mantén para eliminar
			</Text>
			<Animated.View
				className="absolute inset-y-0 left-0 overflow-hidden"
				style={{
					width: holding ? width : 0,
					transitionProperty: "width",
					transitionDuration: holding ? 2000 : 200,
					transitionTimingFunction: holding ? "linear" : EASE_OUT,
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

/** A spend read from a Yape notice: choose its envelope and keep it, or discard it. */
function BankExpense({ onClose }: { onClose: () => void }) {
	const [envelope, setEnvelope] = useState<Envelope>("wants");
	return (
		<View className="flex-1">
			<View className="mb-2 flex-row items-center gap-2">
				<View className="size-6 items-center justify-center rounded-[7px] bg-primary-strong">
					<Text className="font-sans-semibold text-xs text-primary-foreground">Y</Text>
				</View>
				<Text className="font-sans-semibold text-[13px] text-foreground-soft">
					Yape · ahora mismo
				</Text>
			</View>
			<Amount cents={1500} size="l" />
			<Text className="mt-1.5 mb-[18px] font-sans text-base text-foreground-soft">Juan Pérez</Text>
			<EnvelopePicker value={envelope} onChange={setEnvelope} />
			<SheetActions>
				<Button
					label="Guardar"
					onPress={() => {
						const ids = addMovements([
							{ concept: "Juan Pérez", cents: 1500, kind: envelope, bank: "Yape" },
						]);
						onClose();
						showToast("Anotado desde Yape", () => removeMovements(ids));
					}}
				/>
				<TextButton label="Descartar" onPress={onClose} />
			</SheetActions>
		</View>
	);
}

const SLIDERS: { envelope: "needs" | "wants"; other: "needs" | "wants" }[] = [
	{ envelope: "needs", other: "wants" },
	{ envelope: "wants", other: "needs" },
];

/** Sobres: how each income is split. Ahorro is what Necesidades and Gustos leave. */
export function EnvelopesScreen() {
	const demo = useDemo();
	const [split, setSplit] = useState(demo.split);
	const savings = 100 - split.needs - split.wants;
	const shares = splitCents(demo.incomeCents, split);
	return (
		<View className="flex-1 bg-background pt-safe">
			<TopBar onBack={router.back} />
			<ScrollView contentContainerClassName="px-6 pt-2 pb-[140px]">
				<Title>Sobres</Title>
				<Lead>Cómo se reparte cada sueldo de {money(demo.incomeCents)}.</Lead>
				<View className="mt-[18px] mb-2">
					<Split parts={{ needs: split.needs, wants: split.wants, savings }} still />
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
								setSplit(next);
							}}
						/>
						<RowSub>{money(shares[envelope])} por ciclo</RowSub>
					</View>
				))}
				<View className="mt-[22px]">
					<View className="flex-row items-baseline justify-between gap-3">
						<View className="flex-row items-center gap-3">
							<Dot envelope="savings" />
							<Text className="font-sans text-[15px] text-foreground">Ahorro</Text>
						</View>
						<RowValue>{savings}%</RowValue>
					</View>
					<View className="mt-1.5">
						<RowSub>Lo que queda: {money(shares.savings)} por ciclo</RowSub>
					</View>
				</View>
				<View className="mt-[22px]">
					<Help>Si un sobre se va a quedar corto antes de tu cobro, Quipu te avisa.</Help>
				</View>
			</ScrollView>
			<View className="absolute inset-x-6 bottom-safe-or-[34px]">
				<Button
					label="Guardar"
					onPress={() => {
						setDemo({ split });
						router.back();
						showToast("Sobres actualizados");
					}}
				/>
			</View>
		</View>
	);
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

const ALERTS: { key: Alert; name: string; sub: string }[] = [
	{ key: "wants80", name: "Gustos llega al 80%", sub: "Para frenar a tiempo" },
	{ key: "due", name: "Pago por vencer", sub: "Un día antes" },
	{ key: "cycleEnd", name: "Fin de ciclo", sub: "Cómo te fue y qué pasa a Ahorro" },
	{ key: "weekly", name: "Resumen semanal", sub: "Cada lunes a las 8 a. m." },
];

/** Avisos (Plus): only the ones that matter, each with its switch. */
export function AlertsScreen() {
	const { alerts } = useDemo();
	return (
		<View className="flex-1 bg-background pt-safe">
			<TopBar onBack={router.back} />
			<ScrollView contentContainerClassName="px-6 pt-2 pb-[140px]">
				<View className="flex-row items-center gap-2.5">
					<Text className="font-display text-[32px] leading-[35px] tracking-[-0.6px] text-foreground">
						Avisos
					</Text>
					<Pill label="Plus" tone="new" />
				</View>
				<View className="mt-2">
					<Lead>Solo cuando importa. Nada de recordatorios diarios.</Lead>
				</View>
				<View className="mt-3">
					<Group>
						{ALERTS.map((alert) => (
							<GroupRow
								key={alert.key}
								name={alert.name}
								sub={alert.sub}
								role="switch"
								selected={alerts[alert.key]}
								onPress={() => setDemo({ alerts: { ...alerts, [alert.key]: !alerts[alert.key] } })}
							>
								<Toggle on={alerts[alert.key]} />
							</GroupRow>
						))}
					</Group>
				</View>
			</ScrollView>
		</View>
	);
}

const FEATURES: { icon: "chat" | "bell" | "rule"; label: string }[] = [
	{ icon: "chat", label: "Pregúntale a tu plata con tu voz" },
	{ icon: "bell", label: "Avisos antes de quedarte corto" },
	{ icon: "rule", label: "Reglas propias por comercio" },
];

/** Quipu Plus: what it adds, the two plans and the button. */
export function PlusScreen() {
	const { plus } = useDemo();
	const [plan, setPlan] = useState<"year" | "month">("year");
	return (
		<View className="flex-1 bg-background pt-safe">
			<TopBar onBack={router.back} icon="close" />
			<View className="px-6">
				<View className="mb-2 items-center">
					<PlusArt />
				</View>
				<Title center>Quipu Plus</Title>
				<Lead center>Más control, el mismo esfuerzo.</Lead>
				<View className="mt-3.5">
					{FEATURES.map((feature) => (
						<View key={feature.icon} className="min-h-[46px] flex-row items-center gap-3.5">
							<Icon name={feature.icon} size={22} colorClassName="accent-primary" />
							<Text className="font-sans text-[15.5px] text-foreground">{feature.label}</Text>
						</View>
					))}
				</View>
			</View>
			<View className="mt-auto gap-2 px-6 pb-safe-or-[34px]">
				<Plan
					selected={plan === "year"}
					name="Anual"
					badge="Ahorra 42%"
					monthly="S/ 7.49 al mes"
					price="S/ 89.90"
					per="al año"
					onPress={() => setPlan("year")}
				/>
				<Plan
					selected={plan === "month"}
					name="Mensual"
					price="S/ 12.90"
					per="al mes"
					onPress={() => setPlan("month")}
				/>
				<View className="mt-1.5">
					<Button
						label={plus ? "Mantener mi plan" : "Continuar"}
						onPress={() => {
							setDemo({ plus: true });
							router.back();
							showToast(plus ? "Tu plan está al día" : "Ya tienes Quipu Plus");
						}}
					/>
				</View>
				<Text className="mt-0.5 text-center font-sans text-xs text-muted-foreground">
					Renovación automática. Cancela cuando quieras.
				</Text>
				<TextButton label="Restaurar compra" tone="muted" />
			</View>
		</View>
	);
}

/** q-plan: a plan with its radio, its name and its price. */
function Plan({
	selected,
	name,
	badge,
	monthly,
	price,
	per,
	onPress,
}: {
	selected: boolean;
	name: string;
	badge?: string;
	monthly?: string;
	price: string;
	per: string;
	onPress: () => void;
}) {
	return (
		<Tap
			box={
				selected
					? "min-h-16 flex-row items-center gap-3.5 rounded-[18px] border-[1.5px] border-foreground bg-popover px-4"
					: "min-h-16 flex-row items-center gap-3.5 rounded-[18px] border-[1.5px] border-muted bg-muted px-4"
			}
			role="radio"
			selected={selected}
			label={name}
			onPress={onPress}
		>
			<Radio on={selected} />
			<View className="flex-1 gap-0.5">
				<View className="flex-row items-center gap-2">
					<Text className="font-sans-semibold text-[15px] text-foreground">{name}</Text>
					{badge ? <Pill label={badge} tone="ok" /> : null}
				</View>
				{monthly ? <RowSub>{monthly}</RowSub> : null}
			</View>
			<View className="items-end">
				<Text className="font-sans-semibold text-[15px] text-foreground tabular-nums">{price}</Text>
				<Text className="font-sans text-xs text-muted-foreground">{per}</Text>
			</View>
		</Tap>
	);
}

/** Permiso del banco (Android): why Quipu wants to read notifications. */
export function BankScreen() {
	return (
		<View className="flex-1 bg-background pt-safe">
			<TopBar onBack={router.back}>
				<View className="mr-4">
					<Pill label="Solo Android" tone="info" />
				</View>
			</TopBar>
			<View className="mt-2.5 mb-1 items-center">
				<BankArt />
			</View>
			<View className="px-7">
				<Title center>Anota sin escribir nada</Title>
				<Lead center>
					Quipu lee solo los avisos del banco y Yape que elijas, para anotar tus gastos. Nada más.
				</Lead>
			</View>
			<View className="mt-auto gap-1.5 px-6 pb-safe-or-[34px]">
				<Button label="Permitir" onPress={() => router.push("/bank-apps")} />
				<TextButton label="Ahora no" onPress={router.back} />
			</View>
		</View>
	);
}

const BANKS: { key: Bank; name: string; letter: string; color: string }[] = [
	{
		key: "bcp",
		name: "BCP",
		letter: "B",
		color: "size-9 items-center justify-center rounded-[10px] bg-envelope-needs",
	},
	{
		key: "yape",
		name: "Yape",
		letter: "Y",
		color: "size-9 items-center justify-center rounded-[10px] bg-primary-strong",
	},
	{
		key: "interbank",
		name: "Interbank",
		letter: "I",
		color: "size-9 items-center justify-center rounded-[10px] bg-envelope-savings",
	},
	{
		key: "bbva",
		name: "BBVA",
		letter: "B",
		color: "size-9 items-center justify-center rounded-[10px] bg-envelope-needs",
	},
	{
		key: "plin",
		name: "Plin",
		letter: "P",
		color: "size-9 items-center justify-center rounded-[10px] bg-warning-foreground",
	},
	{
		key: "scotiabank",
		name: "Scotiabank",
		letter: "S",
		color: "size-9 items-center justify-center rounded-[10px] bg-primary",
	},
];

/** Tus bancos: which apps to read notices from. «Listo» goes back to Ajustes. */
export function BankAppsScreen() {
	const { banks } = useDemo();
	return (
		<View className="flex-1 bg-background pt-safe">
			<TopBar onBack={router.back} />
			<ScrollView contentContainerClassName="px-6 pt-1 pb-[140px]">
				<Title>Tus bancos</Title>
				<Lead>Elige de cuáles leer avisos.</Lead>
				<View className="mt-3">
					{BANKS.map((bank) => (
						<Tap
							key={bank.key}
							className="-mx-3"
							box="min-h-[58px] flex-row items-center justify-between gap-3 rounded-2xl px-3 py-2.5"
							pressedBox="min-h-[58px] flex-row items-center justify-between gap-3 rounded-2xl bg-muted px-3 py-2.5"
							scale={1}
							role="checkbox"
							selected={banks[bank.key]}
							label={bank.name}
							onPress={() => setDemo({ banks: { ...banks, [bank.key]: !banks[bank.key] } })}
						>
							<View className="flex-row items-center gap-3">
								<View className={bank.color}>
									<Text className="font-sans-semibold text-[15px] text-primary-foreground">
										{bank.letter}
									</Text>
								</View>
								<Text className="font-sans text-[15px] text-foreground">{bank.name}</Text>
							</View>
							<CheckBox on={banks[bank.key]} />
						</Tap>
					))}
				</View>
			</ScrollView>
			<View className="absolute inset-x-6 bottom-safe-or-[34px]">
				<Button
					label="Listo"
					onPress={() => {
						// The simulated notice is a Yape one: without Yape on, none comes.
						setDemo({ bankNotice: banks.yape });
						router.dismissTo("/settings");
					}}
				/>
			</View>
		</View>
	);
}
