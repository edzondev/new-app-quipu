import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { FREE_BANKS } from "@/features/plus/plus";
import { usePlus } from "@/features/plus/use-plus";
import {
	type Bank,
	getBanks,
	isAccessEnabled,
	openAccessSettings,
	setChosenBanks,
} from "../../../modules/quipu-detection";
import { askPostNotifications, canPostNotifications } from "./notification-permission";

export type Step = "home" | "banks" | "consent" | "blocked";

/**
 * The state of «Detección de gastos»: the banks, the Android permissions, which step shows and which
 * banks are kept without Plus. The screen only draws it.
 */
export function useDetectionSetup() {
	const { hasPlus } = usePlus();
	const [plusOpen, setPlusOpen] = useState(false);
	const [pickerOpen, setPickerOpen] = useState(false);
	const [kept, setKept] = useState<string[] | null>(null);
	const [step, setStep] = useState<Step>("home");
	const [banks, setBanks] = useState<Bank[]>([]);
	const [ready, setReady] = useState(false);
	const [access, setAccess] = useState(false);
	const [notifications, setNotifications] = useState(true);
	const [picked, setPicked] = useState<string[] | null>(null);
	const waiting = useRef(false);

	useEffect(() => {
		let alive = true;
		void Promise.all([getBanks(), canPostNotifications()]).then(([rows, canPost]) => {
			if (!alive) return;
			setBanks(rows);
			setNotifications(canPost);
			setAccess(isAccessEnabled());
			const connected = rows.filter((bank) => bank.chosen && bank.installed).length;
			// Undefined while Convex loads: only a known Gratis asks to choose 2 banks.
			setPickerOpen(hasPlus === false && connected > FREE_BANKS);
			setReady(true);
		});
		return () => {
			alive = false;
		};
	}, [hasPlus]);

	useEffect(() => {
		const sub = AppState.addEventListener("change", (state) => {
			if (state !== "active") return;
			const enabled = isAccessEnabled();
			setAccess(enabled);
			void canPostNotifications().then(setNotifications);
			if (!waiting.current) return;
			waiting.current = false;
			setStep(enabled ? "home" : "blocked");
		});
		return () => sub.remove();
	}, []);

	const selected =
		picked ?? banks.filter((bank) => bank.chosen && bank.installed).map((bank) => bank.packageName);
	const keptBanks = kept ?? selected.slice(0, FREE_BANKS);
	const paused =
		hasPlus === false ? selected.filter((packageName) => !keptBanks.includes(packageName)) : [];
	const chosenBanks = banks.filter((bank) => selected.includes(bank.packageName));

	function openSettings() {
		waiting.current = true;
		openAccessSettings();
	}

	async function accept() {
		setNotifications(await askPostNotifications());
		openSettings();
	}

	function toggleBank(packageName: string) {
		if (!hasPlus && !selected.includes(packageName) && selected.length >= FREE_BANKS) {
			setPlusOpen(true);
			return;
		}
		setPicked(
			selected.includes(packageName)
				? selected.filter((id) => id !== packageName)
				: [...selected, packageName],
		);
	}

	async function continueBanks() {
		await setChosenBanks(selected);
		setBanks((rows) =>
			rows.map((bank) => ({ ...bank, chosen: selected.includes(bank.packageName) })),
		);
		setStep(access ? "home" : "consent");
	}

	function keepBanks(names: string[]) {
		setKept(names);
		setPickerOpen(false);
	}

	return {
		ready,
		banks,
		step,
		access,
		notifications,
		selected,
		keptBanks,
		paused,
		chosenBanks,
		plusOpen,
		pickerOpen,
		setStep,
		setPlusOpen,
		setPickerOpen,
		openSettings,
		accept,
		toggleBank,
		continueBanks,
		keepBanks,
	};
}

export type DetectionSetup = ReturnType<typeof useDetectionSetup>;
