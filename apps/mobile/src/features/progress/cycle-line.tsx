import { type Envelope, ENVELOPE_LABELS } from "@quipu/backend/shared/budget";
import { Text, View } from "react-native";
import { ENVELOPE_DOT } from "@/lib/envelope-dot";

export function CycleLine({
	envelope,
	detail,
	result,
	over,
}: {
	envelope: Envelope;
	detail: string;
	result: string;
	over: boolean;
}) {
	return (
		<View className="flex-row items-center justify-between gap-2.5 py-1.5">
			<View className="min-w-0 flex-1 flex-row items-center gap-2.5">
				<View className={`size-2 shrink-0 rounded-full ${ENVELOPE_DOT[envelope]}`} />
				<View className="min-w-0 flex-1">
					<Text className="text-sm text-foreground" numberOfLines={1}>
						{ENVELOPE_LABELS[envelope]}
					</Text>
					<Text className="font-mono text-xs text-muted-foreground" numberOfLines={1}>
						{detail}
					</Text>
				</View>
			</View>
			<Text
				className={`shrink-0 font-mono text-[13px] ${over ? "text-warning-foreground" : "text-foreground"}`}
			>
				{result}
			</Text>
		</View>
	);
}
