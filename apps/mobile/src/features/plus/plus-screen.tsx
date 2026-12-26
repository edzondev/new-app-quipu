// Quipu Plus: the plans of Google Play, or the plan the person already has and where to manage it.
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { type ErrorBoundaryProps, router } from "expo-router";
import { type ReactNode, useEffect, useState } from "react";
import { Linking, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { Icon, type IconName, useColor } from "@/lib/icons";
import { report } from "@/lib/report";
import {
	Button,
	Lead,
	LoadError,
	Loading,
	Pill,
	Radio,
	RowSub,
	Tap,
	TextButton,
	TopBar,
} from "@/lib/ui";
import { planLine, trialDays, yearlySaving } from "./plus-rules";
import { buy, loadPlans, type Plans, restore, SELLS_PLUS } from "./purchases";

const FEATURES: { icon: IconName; label: string }[] = [
	{ icon: "chat", label: "Pregúntale a tu plata sin límite" },
	{ icon: "bell", label: "Avisos antes de quedarte corto" },
	{ icon: "tag", label: "Reglas propias por comercio" },
	{ icon: "bank", label: "Anota los avisos de tu banco" },
];

const NOT_FOUND = "No encontramos una compra de Quipu Plus en tu cuenta de Google Play.";
const FAILED = "No pudimos completar la compra. Inténtalo otra vez.";
const PENDING = "Google Play aún procesa tu pago. Plus se activa cuando lo confirme.";
const NO_PLANS = "No pudimos cargar los planes. Inténtalo otra vez.";
const OWNED = "Tu cuenta de Google ya tiene Quipu Plus. Toca «Restaurar compra».";

/** Plus comes from the server: the purchase only waits until RevenueCat's webhook gives it. */
export function PlusScreen() {
	const profile = useQuery(api.profiles.myProfile);
	const status = useQuery(api.plus.status);
	return (
		<View className="flex-1 bg-background pt-safe">
			<TopBar close onBack={close} />
			{status === undefined || !profile ? (
				<Loading />
			) : status ? (
				<>
					<Intro
						active
						lead={status.source === "play" ? planLine(status) : "Tu plan está activo."}
					/>
					<Foot>
						<Button label="Listo" onPress={close} />
						{/* Google Play's own page for subscriptions. A Plus paid on the web has no link here. */}
						{status.source === "play" ? (
							<TextButton
								label="Administrar en Google Play"
								onPress={() => void Linking.openURL(status.manageUrl)}
							/>
						) : null}
					</Foot>
				</>
			) : (
				<Paywall userId={profile.id} />
			)}
		</View>
	);
}

/** Back to where Plus was opened; from a link, with nothing behind, to Inicio. */
function close() {
	if (router.canGoBack()) router.back();
	else router.replace("/");
}

export function PlusErrorBoundary({ retry }: ErrorBoundaryProps) {
	return <LoadError message="No pudimos cargar Quipu Plus." retry={retry} />;
}

type Step = "choose" | "buying" | "waiting";

/** A: the plans. B: paid, waiting for the server. C: an error in amber. */
function Paywall({ userId }: { userId: string }) {
	const [plans, setPlans] = useState<Plans | null>(null);
	const [picked, setPicked] = useState<"yearly" | "monthly">("yearly");
	const [step, setStep] = useState<Step>("choose");
	const [error, setError] = useState("");
	const [tries, setTries] = useState(0);

	useEffect(() => {
		if (!SELLS_PLUS) return;
		loadPlans(userId).then(setPlans, (caught) => {
			report("planes de Plus", caught);
			setError(NO_PLANS);
		});
	}, [userId, tries]);

	const yearly = plans?.yearly?.product;
	const monthly = plans?.monthly?.product;
	const saving = yearly && monthly ? yearlySaving(monthly.price, yearly.price) : null;
	const plan = plans?.[picked] ?? null;
	// Google Play leaves the trial out for someone who already used it.
	const trial = plan?.product.defaultOption?.freePhase?.billingPeriod;
	const freeDays = trial ? trialDays(trial) : null;

	async function purchase() {
		if (!plan) return;
		setError("");
		setStep("buying");
		try {
			const bought = await buy(userId, plan);
			if (bought === "pending") setError(PENDING);
			if (bought === "owned") setError(OWNED);
			setStep(bought === "bought" ? "waiting" : "choose");
		} catch (caught) {
			report("comprar Plus", caught);
			setError(FAILED);
			setStep("choose");
		}
	}

	async function restorePurchase() {
		setError("");
		setStep("buying");
		try {
			const found = await restore(userId);
			if (!found) setError(NOT_FOUND);
			setStep(found ? "waiting" : "choose");
		} catch (caught) {
			report("restaurar Plus", caught);
			setError(FAILED);
			setStep("choose");
		}
	}

	return (
		<>
			<Intro active={false} lead="Más control, el mismo esfuerzo." />
			<Foot>
				{yearly ? (
					<PlanCard
						on={picked === "yearly"}
						name="Anual"
						pill={saving ? `Ahorra ${saving}%` : null}
						sub={yearly.pricePerMonthString ? `${yearly.pricePerMonthString} al mes` : null}
						price={yearly.priceString}
						per="al año"
						onPress={() => setPicked("yearly")}
					/>
				) : null}
				{monthly ? (
					<PlanCard
						on={picked === "monthly"}
						name="Mensual"
						pill={null}
						sub={null}
						price={monthly.priceString}
						per="al mes"
						onPress={() => setPicked("monthly")}
					/>
				) : null}
				{SELLS_PLUS && !plans && !error ? <Loading /> : null}
				{error ? (
					<Text className="mt-1 text-center font-sans text-[13px] leading-[19px] text-warning-foreground">
						{error}
					</Text>
				) : null}
				<View className="mt-1.5">
					<Button
						label={step === "waiting" ? "Activando Plus…" : "Continuar"}
						waiting={step !== "choose" || (!plan && !error)}
						onPress={() => {
							if (plan) return void purchase();
							// The plans did not load: «Continuar» asks for them again.
							setError("");
							setTries(tries + 1);
						}}
					/>
				</View>
				{step === "waiting" ? (
					<Fine>Google Play confirmó tu pago. Esto toma unos segundos.</Fine>
				) : error ? null : (
					<>
						{freeDays ? <Fine>{`${freeDays} días gratis.`}</Fine> : null}
						<Fine>Renovación automática. Cancela cuando quieras en Google Play.</Fine>
					</>
				)}
				{SELLS_PLUS ? (
					<TextButton
						label="Restaurar compra"
						tone="muted"
						onPress={step === "choose" ? () => void restorePurchase() : undefined}
					/>
				) : null}
			</Foot>
		</>
	);
}

/** The quipu, the title (with «Activo» once Plus is on), the lead and what Plus brings. */
function Intro({ active, lead }: { active: boolean; lead: string }) {
	return (
		<View className="px-6">
			<View className="mb-2 items-center">
				<Cords />
			</View>
			<View className="mb-2 flex-row items-center justify-center gap-2.5">
				<Text className="font-display text-[32px] leading-[35px] tracking-[-0.6px] text-foreground">
					Quipu Plus
				</Text>
				{active ? <Pill>Activo</Pill> : null}
			</View>
			<Lead center>{lead}</Lead>
			<View className="mt-3.5">
				{FEATURES.map((feature) => (
					<View key={feature.label} className="min-h-[46px] flex-row items-center gap-3.5">
						<Icon name={feature.icon} size={22} colorClassName="accent-primary" />
						<Text className="font-sans text-[15.5px] text-foreground">{feature.label}</Text>
					</View>
				))}
			</View>
		</View>
	);
}

/** q-foot: the buttons at the bottom of the screen. */
function Foot({ children }: { children: ReactNode }) {
	return <View className="absolute inset-x-6 bottom-safe-or-[34px] gap-2">{children}</View>;
}

function Fine({ children }: { children: string }) {
	return <Text className="text-center font-sans text-xs text-muted-foreground">{children}</Text>;
}

/** q-plan: one plan with Google Play's price. */
function PlanCard({
	on,
	name,
	pill,
	sub,
	price,
	per,
	onPress,
}: {
	on: boolean;
	name: string;
	pill: string | null;
	sub: string | null;
	price: string;
	per: string;
	onPress: () => void;
}) {
	return (
		<Tap
			box={
				on
					? "min-h-16 flex-row items-center gap-3.5 rounded-[18px] border-[1.5px] border-foreground bg-popover px-4"
					: "min-h-16 flex-row items-center gap-3.5 rounded-[18px] border-[1.5px] border-muted bg-muted px-4"
			}
			scale={0.98}
			role="radio"
			selected={on}
			label={`${name}, ${price} ${per}`}
			onPress={onPress}
		>
			<Radio on={on} />
			<View className="flex-1 gap-0.5">
				<View className="flex-row items-center gap-2">
					<Text className="font-sans-semibold text-[15px] text-foreground">{name}</Text>
					{pill ? <Pill>{pill}</Pill> : null}
				</View>
				{sub ? <RowSub>{sub}</RowSub> : null}
			</View>
			<View className="items-end">
				<Text className="font-sans-semibold text-[15px] text-foreground tabular-nums">{price}</Text>
				<Text className="font-sans text-xs text-muted-foreground">{per}</Text>
			</View>
		</Tap>
	);
}

/** The design's quipu: a cord with four threads and their knots. */
function Cords() {
	const ink = useColor("--color-foreground");
	const clay = useColor("--color-primary");
	const needs = useColor("--color-envelope-needs");
	const savings = useColor("--color-envelope-savings");
	return (
		<Svg width={120} height={80} viewBox="0 0 120 80">
			<Path
				d="M8 14C44 20 76 20 112 14"
				stroke={ink}
				fill="none"
				strokeWidth={4}
				strokeLinecap="round"
			/>
			<Path d="M26 18V60" stroke={clay} fill="none" strokeWidth={3.5} strokeLinecap="round" />
			<Circle cx={26} cy={34} r={5} fill={clay} />
			<Path d="M48 18V72" stroke={needs} fill="none" strokeWidth={3.5} strokeLinecap="round" />
			<Circle cx={48} cy={38} r={5} fill={needs} />
			<Path d="M70 18V60" stroke={savings} fill="none" strokeWidth={3.5} strokeLinecap="round" />
			<Circle cx={70} cy={42} r={5} fill={savings} />
			<Path d="M92 18V72" stroke={clay} fill="none" strokeWidth={3.5} strokeLinecap="round" />
			<Circle cx={92} cy={46} r={5} fill={clay} />
		</Svg>
	);
}
