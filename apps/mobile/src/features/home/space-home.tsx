import type { ReactNode } from "react";
import { Text, View } from "react-native";
import type { CommitmentItem } from "@/features/commitments/commitments";
import { DailyLabel } from "./daily-label";
import { DayNumber } from "./day-number";
import { DueSoon } from "./due-soon";
import { EmptyCycle } from "./empty-cycle";
import { Envelopes } from "./envelopes";
import { type Home, spendSubtitle, todaySpendSummary } from "./today-spend";

/** Inicio of a space with its cycle. `together`: Nuestro espacio (C4); `children` go under the day number. */
export function SpaceHome({
	home,
	items,
	today,
	together = false,
	children,
}: {
	home: Home;
	items: CommitmentItem[];
	today: string;
	together?: boolean;
	children?: ReactNode;
}) {
	// Nuestro espacio shows its number (S/ 0.00) even with no income, like the web.
	if (home.empty && !together) {
		return (
			<EmptyCycle
				startDate={home.startDate}
				endDate={home.endDate}
				planIncomeCents={home.planIncomeCents}
			/>
		);
	}

	const hero = todaySpendSummary(home, together);

	return (
		<>
			<DailyLabel label={hero.label} home={home} together={together} />
			<View className="mt-2">
				<DayNumber
					whole={hero.whole}
					decimals={hero.decimals}
					over={hero.over}
					testID="home-daily-amount"
				/>
			</View>
			<Text className="mt-2.5 text-[13px] text-muted-foreground">
				{spendSubtitle(home, together, hero.daily)}
			</Text>
			{children}

			<View className="mt-[22px]">
				<Envelopes home={home} />
			</View>

			<DueSoon items={items} today={today} />
		</>
	);
}
