// Tus bancos: which of the installed bank apps Quipu reads. «Listo» also asks Android 13+ to let
// Quipu post its own notices: without that it cannot ask, and it says so.
import type { ErrorBoundaryProps } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, PermissionsAndroid, Platform, Text, View } from "react-native";
import {
	Button,
	CheckBox,
	Help,
	Lead,
	LoadError,
	Loading,
	RowSub,
	Tap,
	TextButton,
	Title,
	TopBar,
} from "@/lib/ui";
import {
	type Bank,
	getBanks,
	openAccessSettings,
	setChosenBanks,
} from "../../../modules/quipu-detection";
import { bankLook } from "./detection-rules";
import { backToSettings, useAccess } from "./use-access";

/** Whether Android lets Quipu post its own notices. Before Android 13 there is nothing to ask. */
export async function canNotify(): Promise<boolean> {
	if (Platform.OS !== "android" || Platform.Version < 33) return true;
	return PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
}

export function BanksScreen() {
	const [banks, setBanks] = useState<Bank[] | null>(null);
	const [chosen, setChosen] = useState<string[]>([]);
	const [denied, setDenied] = useState(false);
	const { checks } = useAccess();

	useEffect(() => {
		void getBanks().then((all) => {
			const installed = all.filter((bank) => bank.installed);
			setBanks(installed);
			setChosen(installed.filter((bank) => bank.chosen).map((bank) => bank.packageName));
		});
	}, []);

	// Back from Android's settings, where they may have allowed it.
	useEffect(() => {
		void canNotify().then((can) => can && setDenied(false));
	}, [checks]);

	function toggle(packageName: string) {
		// «Listo» comes back, to save what they changed.
		setDenied(false);
		setChosen(
			chosen.includes(packageName)
				? chosen.filter((other) => other !== packageName)
				: [...chosen, packageName],
		);
	}

	async function done() {
		await setChosenBanks(chosen);
		if (Platform.OS === "android" && Platform.Version >= 33) {
			await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
		}
		// With no bank chosen there is nothing to ask about.
		if (chosen.length > 0 && !(await canNotify())) return setDenied(true);
		backToSettings();
	}

	return (
		<View className="flex-1 bg-background pt-safe">
			<TopBar onBack={backToSettings} />
			<View className="px-6 pt-1">
				<Title>Tus bancos</Title>
				<Lead>Elige de cuáles leer avisos.</Lead>
				{banks === null ? (
					<Loading />
				) : (
					<View className="mt-3">
						{banks.map((bank) => {
							const look = bankLook(bank.packageName, bank.name);
							const on = chosen.includes(bank.packageName);
							return (
								<Tap
									key={bank.packageName}
									className="-mx-3"
									box="min-h-[62px] flex-row items-center justify-between gap-3 rounded-2xl px-3 py-2"
									pressedBox="min-h-[62px] flex-row items-center justify-between gap-3 rounded-2xl bg-muted px-3 py-2"
									scale={1}
									role="checkbox"
									selected={on}
									label={`${bank.name}, ${look.sub}`}
									onPress={() => toggle(bank.packageName)}
								>
									<View className="min-w-0 flex-1 flex-row items-center gap-3">
										<View className={look.badge}>
											<Text className="font-sans-semibold text-[15px] text-primary-foreground">
												{look.letter}
											</Text>
										</View>
										<View className="min-w-0 flex-1 gap-[3px]">
											<Text className="font-sans text-[15px] text-foreground">{bank.name}</Text>
											<RowSub>{look.sub}</RowSub>
										</View>
									</View>
									<CheckBox on={on} />
								</Tap>
							);
						})}
					</View>
				)}
				<View className="mt-3.5 gap-1">
					<Help>Plin no tiene app propia: te llega por la app de tu banco.</Help>
					<Help>Solo ves las apps instaladas en este teléfono.</Help>
				</View>
			</View>
			<View className="absolute inset-x-6 bottom-safe-or-[34px] gap-1.5">
				{denied ? (
					<>
						<Text className="mb-1.5 text-center font-sans text-[13px] leading-[19px] text-warning-foreground">
							Quipu no puede avisarte. Activa sus notificaciones en los ajustes del teléfono.
						</Text>
						<Button label="Abrir ajustes" onPress={() => void Linking.openSettings()} />
					</>
				) : (
					<Button label="Listo" waiting={banks === null} onPress={() => void done()} />
				)}
				<TextButton label="Quitar acceso" tone="muted" onPress={openAccessSettings} />
			</View>
		</View>
	);
}

export function DetectionErrorBoundary({ retry }: ErrorBoundaryProps) {
	return <LoadError message="No pudimos cargar tus bancos." retry={retry} />;
}
