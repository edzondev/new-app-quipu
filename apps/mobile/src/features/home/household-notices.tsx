import { useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { formatCents } from "@quipu/backend/shared/budget";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { Text, View } from "react-native";
import Lock from "reicon-react-native/icons/Lock";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import type { Household } from "@/features/household/space";
import { useSpace } from "@/features/household/space-context";
import { useThemeColor } from "@/lib/use-theme-color";

/** J17: the household's Plus lapsed, so it can be read but not written. */
function ReadOnlyBar({ plus }: { plus: Household["plus"] }) {
	const foreground = useThemeColor("--color-foreground");

	return (
		<View
			testID="household-readonly-bar"
			className="mt-4 gap-2.5 rounded-[18px] bg-muted px-3.5 py-3"
		>
			<View className="flex-row items-start gap-2.5">
				<View className="mt-0.5 shrink-0">
					<Lock size={18} color={foreground} />
				</View>
				<Text className="min-w-0 flex-1 text-[13px] leading-[19.5px] text-foreground">
					{plus.payerName === null ? null : (
						<Text className="font-semibold">{`El Plus de ${plus.payerName} venció. `}</Text>
					)}
					Pueden ver todo, pero no anotar.
				</Text>
			</View>
			<Button
				label={plus.payerIsMe ? "Renovar" : "Pagar yo"}
				testID="household-readonly-cta"
				onPress={() => router.push("/plus?feature=space")}
			/>
		</View>
	);
}

/** What the other did that this person has not closed: they left, or took money from the fund. */
export function HouseholdNotices({ household }: { household: Household }) {
	const { readOnly } = useSpace();
	const dismissLeft = useMutation({
		mutationFn: useConvexMutation(api.household.dismissPartnerLeft),
	});
	const dismissWithdrawal = useMutation({
		mutationFn: useConvexMutation(api.household.dismissWithdrawalNotice),
	});
	const { partnerLeft, withdrawalNotice } = household;

	return (
		<>
			{readOnly ? <ReadOnlyBar plus={household.plus} /> : null}
			{partnerLeft ? (
				<View testID="household-partner-left-banner" className="mt-4">
					<Notice onDismiss={() => dismissLeft.mutate({})}>
						{`${partnerLeft} salió de Nuestro espacio.`}
					</Notice>
				</View>
			) : null}
			{withdrawalNotice ? (
				<View testID="household-withdrawal-banner" className="mt-4">
					<Notice onDismiss={() => dismissWithdrawal.mutate({})}>
						{`${withdrawalNotice.name} retiró S/ ${formatCents(withdrawalNotice.amountCents)} del fondo.`}
					</Notice>
				</View>
			) : null}
		</>
	);
}
