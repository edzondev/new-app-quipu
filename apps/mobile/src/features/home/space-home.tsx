import type { ReactNode } from "react";
import { Text } from "react-native";
import Animated from "react-native-reanimated";
import { Notice } from "@/components/ui/notice";
import type { CommitmentItem } from "@/features/commitments/commitments";
import { enterAt } from "@/lib/motion";
import { DailyLabel } from "./daily-label";
import { DayNumber } from "./day-number";
import { DueSoon } from "./due-soon";
import { EmptyCycle } from "./empty-cycle";
import { EnvelopeRows } from "./envelope-rows";
import { EnvelopesHeader } from "./envelopes-header";
import { PayLateLine } from "./pay-late-line";
import { crisisNote, type Home, isPayLate, spendSubtitle, todaySpendSummary } from "./today-spend";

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
			<Animated.View entering={enterAt(0)} className="grow">
				<EmptyCycle
					startDate={home.startDate}
					endDate={home.endDate}
					planIncomeCents={home.planIncomeCents}
					today={today}
				/>
			</Animated.View>
		);
	}

	const hero = todaySpendSummary(home, together);
	// C3 and C2c need income in the cycle or not, so they never show together.
	const crisis = crisisNote(home);
	const payLate = isPayLate(home, today, together);

	return (
		<>
			{crisis ? (
				<Animated.View entering={enterAt(0)} className="mt-4">
					<Notice tone="peach">{crisis}</Notice>
				</Animated.View>
			) : null}
			{payLate ? (
				<Animated.View entering={enterAt(0)}>
					<PayLateLine />
				</Animated.View>
			) : null}
			<Animated.View entering={enterAt(0)}>
				<DailyLabel label={hero.label} home={home} together={together} />
			</Animated.View>
			<Animated.View entering={enterAt(1)} className="mt-1.5">
				<DayNumber
					whole={hero.whole}
					decimals={hero.decimals}
					over={hero.over}
					testID="home-daily-amount"
				/>
			</Animated.View>
			<Animated.View entering={enterAt(2)}>
				<Text className="mt-1 text-[13.5px] leading-5 text-muted-foreground">
					{spendSubtitle(home, together, hero.daily && !crisis, payLate)}
				</Text>
				{crisis ? (
					<Text testID="home-crisis-coach" className="mt-3 text-[13.5px] leading-5 text-foreground">
						{together
							? "Hoy no queda margen. Si algo es necesario, regístrenlo igual: se descuenta de su próximo ciclo."
							: "Hoy no queda margen. Si algo es necesario, regístralo igual: se descuenta de tu próximo ciclo."}
					</Text>
				) : null}
				{children}
			</Animated.View>

			<Animated.View entering={enterAt(3)}>
				<EnvelopesHeader home={home} space={together ? "household" : "personal"} />
			</Animated.View>
			<Animated.View entering={enterAt(4)}>
				<EnvelopeRows home={home} />
			</Animated.View>

			<Animated.View entering={enterAt(5)}>
				<DueSoon items={items} today={today} />
			</Animated.View>
		</>
	);
}
