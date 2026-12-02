import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import AngleRight from "reicon-react-native/icons/AngleRight";
import { PressableScale } from "@/components/ui/pressable-scale";
import { SectionLabel } from "@/components/ui/section-label";
import type { Space } from "@/features/household/space";
import { SplitSheet } from "@/features/settings/split-sheet";
import { useThemeColor } from "@/lib/use-theme-color";
import type { Home } from "./today-spend";

/** «Sobres» and «Ver ›», which opens Editar reparto (C5). Nuestro espacio without Plus is read-only: it opens the paywall. */
export function EnvelopesHeader({ home, space }: { home: Home; space: Space }) {
	const foreground = useThemeColor("--color-foreground");
	const [open, setOpen] = useState(false);
	const { data: household } = useQuery(convexQuery(api.household.get, {}));
	const locked = space === "household" && !household?.plus.active;

	return (
		<>
			<View className="mt-9 min-h-7 flex-row items-center justify-between">
				<SectionLabel>Sobres</SectionLabel>
				<PressableScale
					accessibilityRole="button"
					accessibilityLabel="Ver y editar el reparto"
					testID="home-split-open"
					onPress={() => (locked ? router.push("/plus?feature=space") : setOpen(true))}
					className="-my-3 -mr-3 h-12 flex-row items-center gap-0.5 rounded-full pr-2.5 pl-3.5"
				>
					<Text className="text-[13.5px] font-semibold text-foreground">Ver</Text>
					<AngleRight size={14} color={foreground} />
				</PressableScale>
			</View>
			{/* A sibling of the row: the sheet\u0027s host view must not take a slot in it. */}
			<SplitSheet home={home} space={space} isPresented={open} onDismiss={() => setOpen(false)} />
		</>
	);
}
