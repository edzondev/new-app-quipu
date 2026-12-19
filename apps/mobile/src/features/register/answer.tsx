// Pregunta por voz: what was asked and its answer, from the spends of this cycle.
import { Text, View } from "react-native";
import { Amount, Button, Lead, money, Quote, SheetActions } from "@/lib/ui";
import { type Answer, barHeights } from "./answer-rules";

/** The total, how many spends and their average, and what each week spent, this one last. */
export function AnswerSheet({
	answer: { totalCents, count, weeks, singular, plural },
	quote,
	onClose,
}: {
	answer: Answer;
	quote: string;
	onClose: () => void;
}) {
	const heights = barHeights(weeks);
	return (
		<View className="flex-1">
			<Quote>{quote}</Quote>
			<View className="mt-2 items-center">
				<Amount cents={totalCents} size="l" />
			</View>
			{count > 0 ? (
				<>
					<View className="mt-2">
						<Lead center>
							{`${count} ${count === 1 ? singular : plural} · ${money(Math.round(totalCents / count))} en promedio`}
						</Lead>
					</View>
					<View className="mt-6 flex-row items-end justify-center gap-[26px]">
						{heights.map((height, index) => (
							<View key={index} className="items-center gap-2">
								<View
									className={
										index === heights.length - 1
											? "w-[30px] rounded-[7px] bg-primary"
											: "w-[30px] rounded-[7px] bg-primary-soft"
									}
									style={{ height }}
								/>
								<Text className="font-sans text-xs text-muted-foreground">{`S${index + 1}`}</Text>
							</View>
						))}
					</View>
				</>
			) : null}
			<SheetActions>
				<Button label="Listo" onPress={onClose} />
			</SheetActions>
		</View>
	);
}
