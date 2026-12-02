import { Pressable, Text, View } from "react-native";
import Xmark from "reicon-react-native/icons/Xmark";
import AngleRight from "reicon-react-native/icons/AngleRight";
import { PressableScale } from "@/components/ui/pressable-scale";
import { useThemeColor } from "@/lib/use-theme-color";

const TONES = {
	primary: { box: "bg-muted", dot: "bg-primary" },
	warning: { box: "bg-muted", dot: "bg-warning" },
	/** The crisis notice (C3): peach, ink text, amber dot. Never red. */
	peach: { box: "bg-peach", dot: "bg-warning" },
} as const;

/** A quiet line with a dot. `action` goes under the text; `onDismiss` adds the «X» that closes it. */
export function Notice({
	tone = "primary",
	children,
	action,
	onDismiss,
}: {
	tone?: keyof typeof TONES;
	children: string;
	action?: { label: string; onPress: () => void };
	onDismiss?: () => void;
}) {
	const foreground = useThemeColor("--color-foreground");

	return (
		<View className={`flex-row items-start gap-2.5 rounded-[18px] px-3.5 py-3 ${TONES[tone].box}`}>
			<View className={`mt-1.5 size-2 shrink-0 rounded-full ${TONES[tone].dot}`} />
			<View className="min-w-0 flex-1">
				<Text className="text-[13px] leading-[19.5px] font-medium text-foreground">{children}</Text>
				{action ? (
					<PressableScale
						accessibilityRole="button"
						onPress={action.onPress}
						className="-ml-2.5 h-10 flex-row items-center gap-0.5 self-start rounded-full pr-2 pl-2.5"
					>
						<Text className="text-[13px] font-semibold text-foreground">{action.label}</Text>
						<AngleRight size={14} color={foreground} />
					</PressableScale>
				) : null}
			</View>
			{onDismiss ? (
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Cerrar aviso"
					hitSlop={12}
					onPress={onDismiss}
					className="-my-1 -mr-1.5 size-8 shrink-0 items-center justify-center active:opacity-60"
				>
					<Xmark size={18} color={foreground} />
				</Pressable>
			) : null}
		</View>
	);
}
