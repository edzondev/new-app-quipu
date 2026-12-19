// Tus bancos: which of the installed bank apps Quipu reads. «Listo» also asks Android 13+ to let
// Quipu post its own notices.
import type { ErrorBoundaryProps } from "expo-router";
import { useEffect, useState } from "react";
import { PermissionsAndroid, Platform, Text, View } from "react-native";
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
import { backToSettings } from "./use-access";

export function BanksScreen() {
	const [banks, setBanks] = useState<Bank[] | null>(null);
	const [chosen, setChosen] = useState<string[]>([]);

	useEffect(() => {
		void getBanks().then((all) => {
			const installed = all.filter((bank) => bank.installed);
			setBanks(installed);
			setChosen(installed.filter((bank) => bank.chosen).map((bank) => bank.packageName));
		});
	}, []);

	function toggle(packageName: string) {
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
				<Button label="Listo" waiting={banks === null} onPress={() => void done()} />
				<TextButton label="Quitar acceso" tone="muted" onPress={openAccessSettings} />
			</View>
		</View>
	);
}

export function DetectionErrorBoundary({ retry }: ErrorBoundaryProps) {
	return <LoadError message="No pudimos cargar tus bancos." retry={retry} />;
}
