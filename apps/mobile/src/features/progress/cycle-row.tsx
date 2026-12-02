import { AMOUNT_KEYS, wholeSoles } from "@quipu/backend/shared/budget";
import { useState } from "react";
import { Pressable, Text } from "react-native";
import Animated from "react-native-reanimated";
import { ExpandChevron } from "@/components/ui/expand-chevron";
import { enter, exit, layout } from "@/lib/motion";
import { CycleLine } from "./cycle-line";
import { CycleSummary } from "./cycle-summary";
import { leftText, type ProgressCycle } from "./progress";

const SPENDABLE = ["needs", "wants"] as const;

export function CycleRow({
	cycle,
	today,
	defaultOpen,
}: {
	cycle: ProgressCycle;
	today: string;
	defaultOpen: boolean;
}) {
	const [open, setOpen] = useState(defaultOpen);
	const { detail } = cycle;

	if (detail.kind === "unavailable") {
		return (
			<Animated.View layout={layout} className="border-b border-border">
				<CycleSummary cycle={cycle} today={today} icon={null} />
				<Text className="pb-3 pl-5 text-[13px] text-muted-foreground">
					Detalle no disponible para este ciclo
				</Text>
			</Animated.View>
		);
	}

	return (
		<Animated.View layout={layout} className="border-b border-border">
			<Pressable
				accessibilityRole="button"
				accessibilityState={{ expanded: open }}
				onPress={() => setOpen(!open)}
				className="active:opacity-60"
			>
				<CycleSummary cycle={cycle} today={today} icon={<ExpandChevron open={open} />} />
			</Pressable>
			{open ? (
				<Animated.View entering={enter} exiting={exit} className="pb-3 pl-5">
					{SPENDABLE.map((envelope) => {
						const key = AMOUNT_KEYS[envelope];
						const left = leftText(cycle.left[key]);
						return (
							<CycleLine
								key={envelope}
								envelope={envelope}
								detail={`Gastado S/ ${wholeSoles(detail.spent[key])}`}
								result={left.text}
								over={left.over}
							/>
						);
					})}
					{detail.fundedCents > 0 ? (
						<CycleLine
							envelope="savings"
							detail={`Pasó a tu fondo S/ ${wholeSoles(detail.fundedCents)}`}
							result="Guardado"
							over={false}
						/>
					) : null}
				</Animated.View>
			) : null}
		</Animated.View>
	);
}
