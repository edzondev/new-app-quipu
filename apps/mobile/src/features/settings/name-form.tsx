import { NAME_MAX_LENGTH } from "@quipu/backend/shared/budget";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Chips } from "@/components/ui/chips";
import { FieldError } from "@/components/ui/field";
import { TextField } from "@/components/ui/text-field";
import { DEFAULT_SPACE_NAME } from "@/features/household/invite";

// The sheet unmounts its content when it closes: each opening starts from the saved name.
export function NameForm({
	name,
	partnerName,
	myName,
	onSave,
	onClose,
}: {
	name: string | null;
	partnerName: string | null;
	myName: string;
	onSave: (name: string | null) => void;
	onClose: () => void;
}) {
	const [text, setText] = useState(name ?? "");
	const [tooLong, setTooLong] = useState(false);
	const suggestions = [
		DEFAULT_SPACE_NAME,
		"Casa",
		...(partnerName ? [`${myName} y ${partnerName}`] : []),
	];

	function save() {
		const clean = text.trim();
		if (clean.length > NAME_MAX_LENGTH) {
			setTooLong(true);
			return;
		}
		onSave(clean === "" ? null : clean);
		onClose();
	}

	return (
		<View>
			<Text className="text-3xl font-semibold text-foreground">Nombre del espacio</Text>
			<Text className="mt-1 text-sm text-muted-foreground">Lo ven los dos.</Text>
			<Text className="mt-5 text-xs text-muted-foreground">Nombre</Text>
			<TextField
				value={text}
				onChangeText={(value) => {
					setText(value);
					setTooLong(false);
				}}
				placeholder={DEFAULT_SPACE_NAME}
				accessibilityLabel="Nombre"
			/>
			<FieldError className="mt-2">
				{tooLong ? "El nombre tiene máximo 40 caracteres." : null}
			</FieldError>
			<View className="mt-4">
				<Chips
					options={suggestions}
					selectedIndex={suggestions.indexOf(text)}
					onChange={(index) => {
						setText(suggestions[index]);
						setTooLong(false);
					}}
				/>
			</View>
			<View className="mt-5">
				<Button label="Guardar" onPress={save} />
			</View>
		</View>
	);
}
