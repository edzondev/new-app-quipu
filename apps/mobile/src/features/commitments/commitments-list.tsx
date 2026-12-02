import { wholeSoles } from "@quipu/backend/shared/budget";
import { groupCommitments } from "@quipu/backend/shared/commitments";
import { type ReactNode, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Plus from "reicon-react-native/icons/Plus";
import { ExpandChevron } from "@/components/ui/expand-chevron";
import type { Space } from "@/features/household/space";
import { TAB_BAR_SPACE } from "@/features/navigation/tab-bar";
import { enter, exit } from "@/lib/motion";
import { useThemeColor } from "@/lib/use-theme-color";
import { CommitmentItemRow } from "./commitment-item-row";
import { CommitmentRow } from "./commitment-row";
import {
	type CommitmentItem,
	type CommitmentSheetTarget,
	dueLine,
	paidBeforeLine,
	paymentFrequency,
} from "./commitments";
import type { CommitmentsData } from "./use-commitments-data";

function Eyebrow({ children }: { children: ReactNode }) {
	return (
		<Text className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
			{children}
		</Text>
	);
}

export function CommitmentsList({
	space,
	today,
	list,
	onOpenSheet,
	onOpenForm,
}: {
	space: Space;
	today: string;
	list: CommitmentsData;
	onOpenSheet: (target: CommitmentSheetTarget) => void;
	onOpenForm: (id?: CommitmentItem["id"]) => void;
}) {
	const insets = useSafeAreaInsets();
	const foreground = useThemeColor("--color-foreground");
	const [paidBeforeOpen, setPaidBeforeOpen] = useState(false);
	const { items, payments, payableCents, paidCents } = list;
	const groups = groupCommitments(items);

	const renderItem = (item: CommitmentItem, line: string) => (
		<CommitmentItemRow
			key={item.id}
			space={space}
			item={item}
			line={line}
			onOpenPayment={(kind) => onOpenSheet({ kind, id: item.id })}
			onOpenForm={() => onOpenForm(item.id)}
		/>
	);

	return (
		<ScrollView
			className="flex-1"
			contentContainerStyle={{ paddingBottom: insets.bottom + TAB_BAR_SPACE }}
		>
			<Text className="mt-1 text-[13px] text-muted-foreground">
				Reservados antes de que gastes un sol.
			</Text>
			<View className="mt-[22px] flex-row items-center justify-between gap-2.5">
				<Eyebrow>Por pagar este ciclo</Eyebrow>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Añadir compromiso"
					testID="commitments-add"
					onPress={() => onOpenForm()}
					className="size-11 shrink-0 items-center justify-center rounded-full bg-secondary active:opacity-60"
				>
					<Plus size={18} color={foreground} />
				</Pressable>
			</View>
			<View className="flex-row flex-wrap items-baseline gap-x-1.5">
				<Text className="font-mono text-[34px] tracking-tight text-foreground">
					S/ {wholeSoles(payableCents)}
				</Text>
				<Text className="text-[13px] text-muted-foreground">
					· S/ {wholeSoles(paidCents)} ya pagado
				</Text>
			</View>
			{groups.pending.map((item) => renderItem(item, dueLine(item, item.status, today)))}
			{payments.map((payment) => (
				<CommitmentRow
					key={payment.paymentId}
					name={payment.name}
					amountCents={payment.amountCents}
					line={dueLine({ ...payment, frequency: paymentFrequency(payment, items) }, "paid", today)}
					status="paid"
				/>
			))}
			{groups.later.length > 0 ? (
				<View className="mt-[22px]">
					<Eyebrow>Más adelante</Eyebrow>
					{groups.later.map((item) => renderItem(item, dueLine(item, "later", today)))}
				</View>
			) : null}
			{groups.paidBefore.length > 0 ? (
				<View className="mt-3.5">
					<Pressable
						accessibilityRole="button"
						accessibilityState={{ expanded: paidBeforeOpen }}
						testID="commitments-paid-toggle"
						onPress={() => setPaidBeforeOpen(!paidBeforeOpen)}
						className="min-h-11 flex-row items-center justify-between gap-2.5 active:opacity-60"
					>
						<Eyebrow>Pagados antes</Eyebrow>
						<ExpandChevron open={paidBeforeOpen} />
					</Pressable>
					{paidBeforeOpen ? (
						<Animated.View entering={enter} exiting={exit}>
							{groups.paidBefore.map(
								(item) => item.status === "paid" && renderItem(item, paidBeforeLine(item, today)),
							)}
						</Animated.View>
					) : null}
				</View>
			) : null}
		</ScrollView>
	);
}
