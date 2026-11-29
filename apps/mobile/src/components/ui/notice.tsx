import { Pressable, Text, View } from "react-native";
import Xmark from "reicon-react-native/icons/Xmark";
import { RowLink } from "@/components/ui/row-link";
import { useThemeColor } from "@/lib/use-theme-color";

const DOT = { primary: "bg-primary", warning: "bg-warning" } as const;

/** A quiet line with a dot. `action` goes under the text; `onDismiss` adds the «X» that closes it. */
export function Notice({
	tone = "primary",
	children,
	action,
	onDismiss,
}: {
	tone?: keyof typeof DOT;
	children: string;
	action?: { label: string; onPress: () => void };
	onDismiss?: () => void;
}) {
	const foreground = useThemeColor("--color-foreground");

	return (
		<View className="flex-row items-start gap-2.5 rounded-[18px] bg-muted px-3.5 py-3">
			<View className={`mt-1.5 size-2 shrink-0 rounded-full ${DOT[tone]}`} />
			<View className="min-w-0 flex-1">
				<Text className="text-[13px] leading-[19.5px] font-medium text-foreground">{children}</Text>
				{action ? <RowLink {...action} /> : null}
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
