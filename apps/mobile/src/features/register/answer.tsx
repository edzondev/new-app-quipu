// A question and its answer, from the person's movements: a total of some days, or what is left.
import { getLimaDate } from "@quipu/backend/shared/format";
import { Text, View } from "react-native";
import { ENVELOPE_LABELS } from "@/lib/budget";
import { reach } from "@/lib/reach";
import {
	Amount,
	Button,
	Dot,
	Eyebrow,
	Lead,
	money,
	Quote,
	RowName,
	RowSub,
	RowValue,
	SheetActions,
} from "@/lib/ui";
import {
	type Answer,
	answerEyebrow,
	barHeights,
	barLabels,
	leftEyebrow,
	type Total,
} from "./answer-rules";

export function AnswerSheet({
	answer,
	quote,
	onClose,
}: {
	answer: Answer;
	quote: string;
	onClose: () => void;
}) {
	return (
		<View className="flex-1">
			<Quote>{quote}</Quote>
			{answer.kind === "total" ? <TotalAnswer answer={answer} /> : <LeftAnswer answer={answer} />}
			<SheetActions>
				<Button label="Listo" onPress={onClose} />
			</SheetActions>
		</View>
	);
}

/**
 * The total, how many and, for spends, their average, and what each week or month added up. The
 * bar of the week or month going on now is the clay one.
 */
function TotalAnswer({ answer }: { answer: Total }) {
	const { totalCents, count, singular, plural, bars, to } = answer;
	const today = getLimaDate();
	const heights = barHeights(bars);
	const labels = barLabels(answer);
	const counted = `${count} ${count === 1 ? singular : plural}`;
	return (
		<>
			<View className="mt-1">
				<Eyebrow center>{answerEyebrow(answer, today)}</Eyebrow>
			</View>
			<View className="mt-2.5 items-center">
				<Amount cents={totalCents} size="l" />
			</View>
			{count > 0 ? (
				<>
					<View className="mt-2">
						<Lead center>
							{answer.metric === "spent"
								? `${counted} · ${money(Math.round(totalCents / count))} en promedio`
								: counted}
						</Lead>
					</View>
					<View className="mt-6 flex-row items-end justify-center gap-[26px]">
						{heights.map((height, index) => (
							<View key={index} className="items-center gap-2">
								<View
									className={
										index === heights.length - 1 && to === today
											? "w-[30px] rounded-[7px] bg-primary"
											: "w-[30px] rounded-[7px] bg-primary-soft"
									}
									style={{ height }}
								/>
								<Text className="font-sans text-xs text-muted-foreground">{labels[index]}</Text>
							</View>
						))}
					</View>
				</>
			) : null}
		</>
	);
}

/** «¿Cuánto me queda?»: Necesidades and Gustos together, and how far each one reaches. */
function LeftAnswer({ answer }: { answer: Extract<Answer, { kind: "left" }> }) {
	const { needsCents, wantsCents, spent, day, daysLeft } = answer;
	const pace = { day, daysLeft };
	return (
		<>
			<View className="mt-1">
				<Eyebrow center>{leftEyebrow(daysLeft)}</Eyebrow>
			</View>
			<View className="mt-2.5 items-center">
				<Amount cents={needsCents + wantsCents} size="l" />
			</View>
			<View className="mt-3.5">
				{(
					[
						["needs", needsCents, spent.needsCents],
						["wants", wantsCents, spent.wantsCents],
					] as const
				).map(([envelope, cents, spentCents], index) => (
					<View key={envelope}>
						{index > 0 ? <View className="h-px bg-border" /> : null}
						<View className="min-h-[60px] flex-row items-center justify-between gap-3 py-2.5">
							<View className="gap-1">
								<View className="flex-row items-center gap-3">
									<Dot envelope={envelope} />
									<RowName>{ENVELOPE_LABELS[envelope]}</RowName>
								</View>
								<RowSub>{reach(cents, spentCents, pace)}</RowSub>
							</View>
							<RowValue>{money(cents)}</RowValue>
						</View>
					</View>
				))}
			</View>
		</>
	);
}
