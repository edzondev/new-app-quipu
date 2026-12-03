import { AMOUNT_KEYS, ENVELOPE_LABELS, formatCents } from "@quipu/backend/shared/budget";
import { Text, View } from "react-native";
import { EnvelopeBar } from "@/components/ui/envelope-bar";
import { ENVELOPE_DOT } from "@/lib/envelope-dot";
import { envelopeFillPercent, type Home } from "./today-spend";

const ORDER = ["needs", "wants", "savings"] as const;

type Envelope = (typeof ORDER)[number];

function EnvelopeRow({
	envelope,
	index,
	cents,
	assignedCents,
}: {
	envelope: Envelope;
	index: number;
	cents: number;
	assignedCents: number;
}) {
	return (
		<View
			testID={`home-envelope-${envelope}`}
			className={`pt-4 pb-[15px] ${index < ORDER.length - 1 ? "border-b border-border" : ""}`}
		>
			<View className="flex-row items-baseline justify-between gap-2.5">
				<View className="min-w-0 flex-1 flex-row items-center gap-2.5">
					<View className={`size-2 shrink-0 rounded-full ${ENVELOPE_DOT[envelope]}`} />
					<Text className="shrink text-[15.5px] font-semibold text-foreground" numberOfLines={1}>
						{ENVELOPE_LABELS[envelope]}
					</Text>
				</View>
				<Text className="shrink-0 font-mono text-[15.5px] text-foreground">
					S/ {formatCents(Math.max(0, cents))}
				</Text>
			</View>
			<View className="mt-2.5 flex-row items-center gap-3.5">
				<EnvelopeBar
					percent={envelopeFillPercent(cents, assignedCents)}
					colorClassName={ENVELOPE_DOT[envelope]}
					index={index}
				/>
				<Text className="w-32 text-right text-xs font-medium text-muted-foreground">
					{envelope === "savings" ? "Apartado" : ""}
				</Text>
			</View>
		</View>
	);
}

export function EnvelopeRows({ home }: { home: Home }) {
	return ORDER.map((envelope, index) => {
		const key = AMOUNT_KEYS[envelope];
		return (
			<EnvelopeRow
				key={envelope}
				envelope={envelope}
				index={index}
				cents={home[key]}
				assignedCents={home.assigned[key]}
			/>
		);
	});
}
