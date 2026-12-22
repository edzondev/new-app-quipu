// The Android module that reads the chosen banks' notices. Elsewhere (iOS, web, tests) it is absent
// and every function answers as if nothing were detected.
import { requireOptionalNativeModule } from "expo";

export type Bank = {
	name: string;
	packageName: string;
	installed: boolean;
	chosen: boolean;
};

/** A movement read from a notice. Nothing is saved until the person confirms it. */
export type Detection = {
	kind: "expense" | "income";
	cents: number;
	/** Where the money went, or who sent it by Yape or Plin. */
	merchant: string | null;
	bank: string;
	packageName: string;
	/** When the bank posted it, in ms. */
	at: number;
};

type Native = {
	isAccessEnabled(): boolean;
	openAccessSettings(): void;
	getBanks(): Promise<Bank[]>;
	setChosenBanks(packageNames: string[]): Promise<void>;
	getDetection(id: string): Promise<Detection | null>;
	forgetDetection(id: string): Promise<void>;
	setPaused(paused: boolean): Promise<void>;
	forgetEverything(): Promise<void>;
};

const native = requireOptionalNativeModule<Native>("QuipuDetection");

/** Whether this phone can read bank notices at all. */
export const DETECTS = native !== null;

export function isAccessEnabled(): boolean {
	return native?.isAccessEnabled() ?? false;
}

export function openAccessSettings(): void {
	native?.openAccessSettings();
}

export async function getBanks(): Promise<Bank[]> {
	return native ? native.getBanks() : [];
}

export async function setChosenBanks(packageNames: string[]): Promise<void> {
	await native?.setChosenBanks(packageNames);
}

/** The detection a notification opened. Only ids the module stored exist. */
export async function getDetection(id: string): Promise<Detection | null> {
	return native ? native.getDetection(id) : null;
}

export async function forgetDetection(id: string): Promise<void> {
	await native?.forgetDetection(id);
}

/** Paused, no notice is read. The chosen banks and the detections stay for when the person is back. */
export async function setDetectionPaused(paused: boolean): Promise<void> {
	await native?.setPaused(paused);
}

/** The chosen banks, the detections and Quipu's own notices, when the account is deleted. */
export async function forgetEverything(): Promise<void> {
	await native?.forgetEverything();
}
