import { wholeSoles } from "@quipu/backend/shared/budget";
import * as Haptics from "expo-haptics";
import { Pressable, Text, View } from "react-native";
import { SectionLabel } from "@/components/ui/section-label";
import type { Home } from "@/features/home/today-spend";
import { ENVELOPE_DOT } from "@/lib/envelope-dot";
import {
	envelopeBalanceCents,
	EXPENSE_ENVELOPE_LABELS,
	EXPENSE_ENVELOPES,
	type ExpenseEnvelope,
} from "./register";

const soles = (cents: number) => wholeSoles(Math.floor(cents / 100) * 100);

/** «Elige un sobre»: Necesidades or Gustos, each with what is left in it once `home` has loaded. */
export function ExpenseEnvelopes({
	home,
	envelope,
	line,
	onChange,
}: {
	home: Home | undefined;
	envelope: ExpenseEnvelope;
	/** What the expense does to today's number. */
	line: string | null;
	onChange: (envelope: ExpenseEnvelope) => void;
}) {
	return (
		<>
			<View className="mt-[18px]">
				<SectionLabel>Elige un sobre</SectionLabel>
			</View>
			<View className="mt-2.5 flex-row gap-2">
				{EXPENSE_ENVELOPES.map((name, index) => {
					const selected = name === envelope;
					const balance = home ? soles(envelopeBalanceCents(home, name)) : null;
					return (
						<Pressable
							key={name}
							accessibilityRole="button"
							accessibilityState={{ selected }}
							testID={`register-envelope-${name}`}
							accessibilityLabel={
								balance === null
									? EXPENSE_ENVELOPE_LABELS[index]
									: `${EXPENSE_ENVELOPE_LABELS[index]}, S/ ${balance}`
							}
							onPress={() => {
								if (selected) return;
								void Haptics.selectionAsync();
								onChange(name);
							}}
							className={`min-h-[52px] min-w-0 flex-1 justify-center rounded-full px-4 ${selected ? "bg-foreground" : "bg-secondary"}`}
						>
							<View className="flex-row items-center gap-2">
								<View className={`size-2 shrink-0 rounded-full ${ENVELOPE_DOT[name]}`} />
								<Text
									numberOfLines={1}
									className={`min-w-0 shrink text-[13.5px] font-semibold ${selected ? "text-background" : "text-foreground"}`}
								>
									{EXPENSE_ENVELOPE_LABELS[index]}
								</Text>
							</View>
							{balance === null ? null : (
								<Text
									numberOfLines={1}
									className={`ml-4 font-mono text-[11.5px] opacity-75 ${selected ? "text-background" : "text-foreground"}`}
								>
									S/ {balance}
								</Text>
							)}
						</Pressable>
					);
				})}
			</View>
			{line ? (
				<Text
					testID="register-today-line"
					className="mt-3.5 text-[13px] leading-[19px] text-muted-foreground"
				>
					{line}
				</Text>
			) : null}
		</>
	);
}
