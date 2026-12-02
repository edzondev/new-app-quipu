import { Text, View } from "react-native";
import { Chips } from "@/components/ui/chips";
import { Notice } from "@/components/ui/notice";
import { SectionLabel } from "@/components/ui/section-label";
import type { Home } from "@/features/home/today-spend";
import { ENVELOPE_DOT } from "@/lib/envelope-dot";
import { RadioRow } from "./radio-row";
import {
	type CycleChoices,
	DESTINATIONS,
	EXTRA_TYPE_OPTIONS,
	EXTRA_TYPES,
	INCOME_KINDS,
	type IncomeDraft,
	incomeSplitLine,
	incomeTodayLine,
	NEW_EXTRA,
	savingsLine,
} from "./register";

const DESTINATION_DOTS = [undefined, ENVELOPE_DOT.savings] as const;

export function IncomeFields({
	home,
	amountCents,
	income,
	cycles,
	onChange,
}: {
	home: Home;
	amountCents: number;
	income: IncomeDraft;
	cycles: CycleChoices | null;
	onChange: (patch: Partial<IncomeDraft>) => void;
}) {
	const { extra } = income;
	const line = extra?.toSavings
		? savingsLine(home, amountCents)
		: incomeTodayLine(home, amountCents);

	return (
		<View>
			<View className="mt-4">
				<Chips
					options={INCOME_KINDS}
					selectedIndex={extra ? 1 : 0}
					onChange={(index) => onChange({ extra: index === 1 ? NEW_EXTRA : null })}
					optionTestIDs={["register-income-kind-cycle", "register-income-kind-extra"]}
				/>
			</View>

			{extra ? (
				<>
					<View className="mt-[18px]">
						<SectionLabel>Tipo</SectionLabel>
					</View>
					<View className="mt-2.5">
						<Chips
							options={EXTRA_TYPE_OPTIONS}
							selectedIndex={EXTRA_TYPES.indexOf(extra.type)}
							onChange={(index) => onChange({ extra: { ...extra, type: EXTRA_TYPES[index] } })}
							testID="register-extra-type"
							optionTestIDs={EXTRA_TYPES.map((type) => `register-extra-type-${type}`)}
						/>
					</View>
					<View className="mt-[18px]">
						<SectionLabel>¿A dónde va?</SectionLabel>
					</View>
					<View className="mt-2.5">
						<Chips
							options={DESTINATIONS}
							dots={DESTINATION_DOTS}
							selectedIndex={extra.toSavings ? 1 : 0}
							onChange={(index) => onChange({ extra: { ...extra, toSavings: index === 1 } })}
							optionTestIDs={["register-destination-sobres", "register-destination-ahorro"]}
						/>
					</View>
				</>
			) : null}

			{cycles ? (
				<>
					<Text className="mt-4 text-[13px] leading-[19px] text-muted-foreground">
						{cycles.prompt}
					</Text>
					<View accessibilityRole="radiogroup" className="mt-1">
						{cycles.options.map((label, index) => (
							<RadioRow
								key={label}
								label={label}
								selected={income.forNextCycle === (index === 1)}
								onSelect={() => onChange({ forNextCycle: index === 1 })}
							/>
						))}
					</View>
				</>
			) : (
				<>
					{extra ? null : (
						<View className="mt-4">
							<Notice>{incomeSplitLine(home.split)}</Notice>
						</View>
					)}
					{line ? (
						<Text className="mt-3.5 text-[13px] leading-[19px] text-muted-foreground">{line}</Text>
					) : null}
				</>
			)}
		</View>
	);
}
