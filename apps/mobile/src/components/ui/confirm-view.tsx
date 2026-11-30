import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

/** The web's confirmation, in the same sheet like D4: one sheet never opens another on top. */
export function ConfirmView({
	title,
	body,
	confirmLabel,
	cancelLabel,
	pending,
	error,
	onConfirm,
	onCancel,
	confirmTestID = "confirm-delete",
	cancelTestID = "confirm-cancel",
}: {
	title: string;
	body: string | null;
	confirmLabel: string;
	cancelLabel: string;
	pending: boolean;
	error: string | null;
	onConfirm: () => void;
	onCancel: () => void;
	confirmTestID?: string;
	cancelTestID?: string;
}) {
	return (
		<View>
			<Text className="text-[28px] leading-8 font-semibold text-foreground">{title}</Text>
			{body ? <Text className="mt-2 text-sm leading-5 text-muted-foreground">{body}</Text> : null}
			<FieldError className="mt-3">{error}</FieldError>
			<View className="mt-6 mb-2 gap-2">
				<Button
					label={confirmLabel}
					variant="warning"
					loading={pending}
					testID={confirmTestID}
					onPress={onConfirm}
				/>
				<Button
					label={cancelLabel}
					variant="secondary"
					disabled={pending}
					testID={cancelTestID}
					onPress={onCancel}
				/>
			</View>
		</View>
	);
}
