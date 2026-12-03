import {
	AMOUNT_KEYS,
	ENVELOPE_LABELS,
	type EnvelopeAmounts,
	wholeSoles,
} from "@quipu/backend/shared/budget";
import type { Split } from "@quipu/backend/shared/plan";
import type { ReactNode } from "react";
import * as Haptics from "expo-haptics";
import { Text, View } from "react-native";
import Minus from "reicon-react-native/icons/Minus";
import Plus from "reicon-react-native/icons/Plus";
import { EnvelopeBar } from "@/components/ui/envelope-bar";
import { PressableScale } from "@/components/ui/pressable-scale";
import { ENVELOPE_DOT } from "@/lib/envelope-dot";
import { useThemeColor } from "@/lib/use-theme-color";

const ORDER = ["needs", "wants", "savings"] as const;
const SPLIT_STEP = 5;

function stepSplit(split: Split, key: keyof Split, delta: number): Split {
	return { ...split, [key]: Math.min(100, Math.max(0, split[key] + delta)) };
}

function StepButton({
	label,
	onPress,
	children,
}: {
	label: string;
	onPress: () => void;
	children: ReactNode;
}) {
	return (
		<PressableScale
			accessibilityRole="button"
			accessibilityLabel={label}
			onPress={() => {
				Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Frequent_Tick);
				onPress();
			}}
			className="size-12 items-center justify-center rounded-full bg-secondary"
		>
			{children}
		</PressableScale>
	);
}

/** The three envelopes with −/+ in steps of 5%: Primeros pasos (B4) and Editar reparto (C5). */
export function SplitFields({
	split,
	amounts,
	onChange,
}: {
	split: Split;
	amounts: EnvelopeAmounts;
	onChange: (split: Split) => void;
}) {
	const foreground = useThemeColor("--color-foreground");

	return ORDER.map((envelope, index) => (
		<View key={envelope} className="border-b border-border py-4">
			<View className="flex-row items-center justify-between">
				<View className="flex-row items-center gap-2.5">
					<View className={`size-2 shrink-0 rounded-full ${ENVELOPE_DOT[envelope]}`} />
					<Text className="text-[15px] font-semibold text-foreground">
						{ENVELOPE_LABELS[envelope]}
					</Text>
				</View>
				<View className="flex-row items-center">
					<StepButton
						label={`Bajar ${ENVELOPE_LABELS[envelope]}`}
						onPress={() => onChange(stepSplit(split, envelope, -SPLIT_STEP))}
					>
						<Minus size={16} color={foreground} />
					</StepButton>
					<Text className="w-[60px] text-center font-mono text-[19px] text-foreground">
						{split[envelope]}%
					</Text>
					<StepButton
						label={`Subir ${ENVELOPE_LABELS[envelope]}`}
						onPress={() => onChange(stepSplit(split, envelope, SPLIT_STEP))}
					>
						<Plus size={16} color={foreground} />
					</StepButton>
				</View>
			</View>
			<View className="mt-2.5 flex-row items-center gap-3">
				<EnvelopeBar
					percent={split[envelope]}
					colorClassName={ENVELOPE_DOT[envelope]}
					index={index}
				/>
				<Text className="w-[84px] text-right font-mono text-[13px] text-foreground">
					S/ {wholeSoles(amounts[AMOUNT_KEYS[envelope]])}
				</Text>
			</View>
		</View>
	));
}
