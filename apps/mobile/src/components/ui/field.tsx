import type { ReactNode } from "react";
import { Text, View } from "react-native";

/** A form field: its label in muted text over the control. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
	return (
		<View className="mt-3.5">
			<Text className="text-[13px] text-muted-foreground">{label}</Text>
			{children}
		</View>
	);
}

/** The amber line under a field: why it cannot be saved yet. */
export function FieldError({ children }: { children: string | null | undefined }) {
	if (!children) return null;
	return (
		<Text accessibilityRole="alert" className="mt-1.5 text-[13px] text-warning-foreground">
			{children}
		</Text>
	);
}
