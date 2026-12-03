import {
	formatCents,
	hasTooManyDecimals,
	TOO_MANY_DECIMALS,
	toCents,
} from "@quipu/backend/shared/budget";
import { formatRange } from "@quipu/backend/shared/dates";
import { router } from "expo-router";
import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FieldError } from "@/components/ui/field";
import { canSaveAmount } from "@/features/register/register";
import { useMovementActions } from "@/features/register/use-movement-actions";
import { useThemeColor } from "@/lib/use-theme-color";

/** C2 and C2b: the cycle exists but has no money yet. With the usual pay known, one tap asks «¿Ya te pagaron?». */
export function EmptyCycle({
	startDate,
	endDate,
	planIncomeCents,
	today,
}: {
	startDate: string;
	endDate: string;
	planIncomeCents: number | null;
	today: string;
}) {
	const muted = useThemeColor("--color-muted-foreground");
	const { save, pending, error } = useMovementActions("personal");
	const [amount, setAmount] = useState(
		planIncomeCents === null ? "" : formatCents(planIncomeCents),
	);
	const amountCents = toCents(amount);
	const tooManyDecimals = hasTooManyDecimals(amount);
	const range = (
		<Text className="mt-6 text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
			Ciclo {formatRange(startDate, endDate)}
			{startDate === today ? " · hoy te pagan" : ""}
		</Text>
	);
	if (planIncomeCents === null)
		return (
			<>
				{range}
				<EmptyState
					title="Aún no registras dinero en este ciclo."
					line="Quipu lo reparte en tus sobres."
					action={{
						label: "Registrar ingreso",
						testID: "home-empty-register-income",
						onPress: () => router.push("/register?kind=income"),
					}}
				/>
			</>
		);

	return (
		<View>
			{range}
			<Text className="mt-2 text-[34px] leading-10 font-semibold text-foreground">
				¿Ya te pagaron?
			</Text>
			<Text className="mt-4 text-[13.5px] text-muted-foreground">Lo que te pagan normalmente</Text>
			<View
				className={`mt-1 flex-row items-baseline gap-2 border-b pb-1 ${tooManyDecimals ? "border-warning" : "border-input"}`}
			>
				<Text className="font-mono text-[22px] text-muted-foreground">S/</Text>
				<TextInput
					className="min-w-0 flex-1 font-mono text-[40px] leading-[48px] text-foreground"
					keyboardType="decimal-pad"
					value={amount}
					onChangeText={setAmount}
					placeholder="0.00"
					placeholderTextColor={muted}
					accessibilityLabel="Monto que te pagaron"
					testID="home-empty-amount"
				/>
			</View>
			<Text className="mt-3 text-[13.5px] leading-5 text-muted-foreground">
				¿Fue otro monto? Cámbialo antes de guardar.
			</Text>
			<FieldError>{tooManyDecimals ? TOO_MANY_DECIMALS : error}</FieldError>
			<View className="mt-6">
				<Button
					variant="ink"
					label="Sí, ya me pagaron"
					testID="home-empty-confirm-income"
					disabled={!canSaveAmount(amountCents) || tooManyDecimals}
					loading={pending}
					onPress={() => void save({ kind: "income", amountCents })}
				/>
			</View>
		</View>
	);
}
