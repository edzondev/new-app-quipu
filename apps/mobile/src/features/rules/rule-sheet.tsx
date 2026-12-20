// A rule said or typed, to confirm: «Yape a doña Rosa siempre es mercado». Nothing is saved before
// «Guardar regla».
import { api } from "@quipu/backend/convex/_generated/api";
import { RULES_LIMIT } from "@quipu/backend/shared/messages";
import { useMutation } from "convex/react";
import { View } from "react-native";
import { ENVELOPE_LABELS } from "@/lib/budget";
import { errorText } from "@/lib/errors";
import { useSave } from "@/lib/form";
import { Icon } from "@/lib/icons";
import { Button, Chip, Heading, Help, Lead, Quote, SheetActions, TextButton } from "@/lib/ui";

type Rule = { match: string; note: string | null; envelope: "needs" | "wants" };

/** `onLimit`: Quipu Gratis already keeps 2. */
export function RuleSheet({
	rule: { match, note, envelope },
	quote,
	onClose,
	onLimit,
}: {
	rule: Rule;
	quote: string;
	onClose: () => void;
	onLimit: () => void;
}) {
	const add = useMutation(api.rules.add);
	const { save, saving, error } = useSave();
	const label = ENVELOPE_LABELS[envelope];

	function saveRule() {
		void save(async () => {
			try {
				await add({ match, note, envelope });
			} catch (caught) {
				if (errorText(caught) !== RULES_LIMIT) throw caught;
				onLimit();
				return;
			}
			onClose();
		});
	}

	return (
		<View className="flex-1">
			<Quote>{quote}</Quote>
			<View className="mt-1 mb-3.5 flex-row flex-wrap items-center justify-center gap-2">
				<Chip label={match} look="soft" />
				<Icon name="chevron" size={20} colorClassName="accent-muted-foreground" />
				<Chip label={note ?? label} look="soft" envelope={envelope} />
			</View>
			<Heading center>
				{note ? `¿${match} siempre como ${note}?` : `¿${match} siempre en ${label}?`}
			</Heading>
			<Lead center>Lo anotamos en {label} cada vez que lo digas o escribas.</Lead>
			{error ? (
				<View className="mt-2">
					<Help warn>{error}</Help>
				</View>
			) : null}
			<SheetActions>
				<Button label="Guardar regla" waiting={saving} onPress={saveRule} />
				<TextButton label="Cancelar" onPress={onClose} />
			</SheetActions>
		</View>
	);
}
