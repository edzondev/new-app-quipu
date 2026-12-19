// Before Android's notification access: what Quipu reads and what it never does. If the person comes
// back without turning it on, it says where to find it.
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";
import { Icon, type IconName, useColor } from "@/lib/icons";
import { Button, Lead, Pill, TextButton, Title, TopBar } from "@/lib/ui";
import { openAccessSettings } from "../../../modules/quipu-detection";
import { backToSettings, useAccess } from "./use-access";

const PROMISES: { icon: IconName; label: string }[] = [
	{ icon: "bank", label: "Lee solo los avisos de las apps que elijas." },
	{ icon: "check", label: "Nada se guarda sin que lo confirmes." },
	{ icon: "lock", label: "El resto de tus avisos no sale de tu teléfono." },
];

export function BankAccessScreen() {
	const { enabled, checks } = useAccess();
	// The return to the app after «Permitir»: then a missing access is worth saying.
	const [askedAt, setAskedAt] = useState<number | null>(null);
	const missing = askedAt !== null && checks > askedAt && !enabled;

	useEffect(() => {
		if (enabled) router.replace("/banks");
	}, [enabled]);

	function ask() {
		setAskedAt(checks);
		openAccessSettings();
	}

	return (
		<View className="flex-1 bg-background pt-safe">
			<TopBar onBack={backToSettings}>
				<View className="mr-4">
					<Pill tone="info">Solo Android</Pill>
				</View>
			</TopBar>
			<View className="mt-1.5 mb-0.5 items-center">
				<Notice />
			</View>
			<View className="px-7">
				<Title center>Anota sin escribir nada</Title>
				<Lead center>
					Cuando tu banco te avise de un consumo, o alguien te yapee o plinee, Quipu te pregunta si
					lo anotas.
				</Lead>
				{missing ? (
					<Text className="mt-4 px-1 text-center font-sans text-[13px] leading-[19px] text-warning-foreground">
						Aún no activaste el acceso. Busca Quipu en «Acceso a notificaciones» y actívalo.
					</Text>
				) : null}
			</View>
			{missing ? null : (
				<View className="px-7 pt-3.5">
					{PROMISES.map((promise) => (
						<View key={promise.label} className="min-h-[46px] flex-row items-center gap-3.5">
							<Icon name={promise.icon} size={22} colorClassName="accent-primary" />
							<Text className="flex-1 font-sans text-[14.5px] text-foreground">
								{promise.label}
							</Text>
						</View>
					))}
				</View>
			)}
			<View className="absolute inset-x-6 bottom-safe-or-[34px] gap-1.5">
				{missing ? (
					<Button label="Abrir ajustes" onPress={openAccessSettings} />
				) : (
					<>
						<Text className="mb-1.5 text-center font-sans text-xs text-muted-foreground">
							Android te pedirá activar el acceso a notificaciones.
						</Text>
						<Button label="Permitir" onPress={ask} />
					</>
				)}
				<TextButton label="Ahora no" onPress={backToSettings} />
			</View>
		</View>
	);
}

/** A bank's notice that turns into a knot on Quipu's cord. */
function Notice() {
	const surface = useColor("--color-popover");
	const line = useColor("--color-border");
	const warm = useColor("--color-warm");
	const clay = useColor("--color-primary");
	const dark = useColor("--color-primary-strong");
	const ink = useColor("--color-foreground");
	return (
		<Svg
			width={300}
			height={180}
			viewBox="0 0 300 180"
			accessibilityLabel="Un aviso del banco se vuelve un nudo en la cuerda de Quipu."
		>
			<Rect x={50} y={14} width={200} height={64} rx={22} fill={surface} />
			<Rect x={50.5} y={14.5} width={199} height={63} rx={21.5} fill="none" stroke={line} />
			<Circle cx={82} cy={46} r={14} fill={warm} />
			<Circle cx={82} cy={46} r={6} fill={clay} />
			<Rect x={106} y={34} width={86} height={8} rx={4} fill={ink} fillOpacity={0.78} />
			<Rect x={106} y={50} width={58} height={8} rx={4} fill={ink} fillOpacity={0.28} />
			<Rect x={200} y={34} width={34} height={8} rx={4} fill={clay} />
			<Path
				d="M150 78C155 110 145 140 151 176"
				stroke={clay}
				strokeWidth={4}
				fill="none"
				strokeLinecap="round"
			/>
			<Ellipse cx={150.5} cy={118} rx={7.4} ry={5.8} fill={dark} />
			<Ellipse cx={150} cy={130} rx={7.4} ry={5.8} fill={dark} />
		</Svg>
	);
}
