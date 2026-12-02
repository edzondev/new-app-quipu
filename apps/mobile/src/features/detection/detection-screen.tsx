import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PlusSheet } from "@/features/plus/plus-sheet";
import { DetectionContent } from "./detection-content";
import { PickBanks } from "./pick-banks";
import { useDetectionSetup } from "./use-detection-setup";

export function DetectionScreen() {
	const insets = useSafeAreaInsets();
	const setup = useDetectionSetup();

	return (
		<View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
			{setup.step === "blocked" ? <View className="h-1 bg-warning" /> : null}
			<ScrollView
				className="flex-1"
				contentContainerClassName="px-6 pt-[22px]"
				contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
			>
				<DetectionContent setup={setup} />
			</ScrollView>
			<BottomSheet isPresented={setup.pickerOpen} onDismiss={() => setup.setPickerOpen(false)}>
				<PickBanks
					banks={setup.chosenBanks}
					kept={setup.keptBanks}
					onSave={setup.keepBanks}
					onPlans={() => {
						setup.setPickerOpen(false);
						setup.setPlusOpen(true);
					}}
				/>
			</BottomSheet>
			<PlusSheet
				isPresented={setup.plusOpen}
				onDismiss={() => setup.setPlusOpen(false)}
				feature="banks"
			/>
		</View>
	);
}
