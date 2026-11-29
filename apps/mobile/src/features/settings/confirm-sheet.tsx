import { Text, View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";

export function ConfirmSheet({
	isPresented,
	title,
	body,
	confirmLabel,
	confirmVariant = "primary",
	onConfirm,
	onDismiss,
	confirmTestID,
	cancelTestID,
}: {
	isPresented: boolean;
	title: string;
	body?: string;
	confirmLabel: string;
	/** "warning" for what cannot be undone from here (J18b), in amber, never red. */
	confirmVariant?: "primary" | "warning";
	onConfirm: () => void;
	onDismiss: () => void;
	confirmTestID?: string;
	cancelTestID?: string;
}) {
	return (
		<BottomSheet isPresented={isPresented} onDismiss={onDismiss}>
			<Text className="text-3xl leading-9 font-semibold text-foreground">{title}</Text>
			{body ? <Text className="mt-2 text-sm text-muted-foreground">{body}</Text> : null}
			<View className="mt-6 gap-2">
				<Button
					label={confirmLabel}
					variant={confirmVariant}
					testID={confirmTestID}
					onPress={onConfirm}
				/>
				<Button label="Cancelar" variant="secondary" testID={cancelTestID} onPress={onDismiss} />
			</View>
		</BottomSheet>
	);
}
