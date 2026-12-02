import type { ReactNode } from "react";
import { View } from "react-native";
import { SectionLabel } from "@/components/ui/section-label";

export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
	return (
		<View>
			<View className="mt-8">
				<SectionLabel>{title}</SectionLabel>
			</View>
			{children}
		</View>
	);
}
