import { formatCents } from "@quipu/backend/shared/budget";
import { Text, View } from "react-native";
import { SectionLabel } from "@/components/ui/section-label";
import type { CommitmentItem } from "@/features/commitments/commitments";
import { dueLabel } from "./today-spend";

export function DueSoon({ items, today }: { items: CommitmentItem[]; today: string }) {
	const dueSoon = items.filter((item) => item.status === "upcoming" || item.status === "overdue");
	if (dueSoon.length === 0) return null;

	return (
		<View testID="home-due-section" className="mt-7">
			<SectionLabel>Por pagar</SectionLabel>
			{dueSoon.map((item, index) => (
				<View
					key={item.id}
					testID={`home-due-item-${item.id}`}
					className={`min-h-[60px] flex-row items-center justify-between gap-3 py-2.5 ${index < dueSoon.length - 1 ? "border-b border-border" : ""}`}
				>
					<View className="min-w-0 flex-1">
						<Text className="text-[15.5px] font-semibold text-foreground" numberOfLines={1}>
							{item.name}
						</Text>
						<Text className="mt-0.5 text-[12.5px] text-muted-foreground">
							{dueLabel(item.dueDate, today)}
						</Text>
					</View>
					<Text className="shrink-0 font-mono text-[15.5px] text-foreground">
						S/ {formatCents(item.amountCents)}
					</Text>
				</View>
			))}
		</View>
	);
}
