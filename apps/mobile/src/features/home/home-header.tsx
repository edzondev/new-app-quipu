import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { Avatar } from "@/components/ui/avatar";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Segmented } from "@/components/ui/segmented";
import { DEFAULT_SPACE_NAME } from "@/features/household/invite";
import type { Space } from "@/features/household/space";
import { useSpace } from "@/features/household/space-context";

const SPACES: readonly Space[] = ["personal", "household"];

export function HomeHeader({ name }: { name: string }) {
	const { space, setSpace } = useSpace();
	const { data: household } = useQuery(convexQuery(api.household.get, {}));

	return (
		<View className="min-h-14 flex-row items-center justify-between gap-3">
			<PressableScale
				accessibilityRole="button"
				accessibilityLabel="Abrir Ajustes"
				onPress={() => router.push("/settings")}
				className="max-w-[35%] min-w-0 shrink flex-row items-center gap-3 rounded-full"
			>
				<Avatar name={name} />
				<Text className="shrink text-[15.5px] font-semibold text-foreground" numberOfLines={1}>
					{name}
				</Text>
			</PressableScale>
			{/* Always there: without a household, «Nuestro espacio» is where it gets created (J1). */}
			<View className="min-w-0 shrink">
				<Segmented
					size="sm"
					options={["Personal", household?.name ?? DEFAULT_SPACE_NAME]}
					selectedIndex={SPACES.indexOf(space)}
					onChange={(index) => setSpace(SPACES[index])}
				/>
			</View>
		</View>
	);
}
