// Inicio's warning, with Quipu Plus: the envelope that runs out before payday at the pace of these
// days, and what the other one can give it without running short itself.
import { api } from "@quipu/backend/convex/_generated/api";
import { formatCents } from "@quipu/backend/shared/format";
import { useMutation, useQuery } from "convex/react";
import { Text, View } from "react-native";
import { ENVELOPE_LABELS } from "@/lib/budget";
import { requireConnection, useSave } from "@/lib/form";
import { dayMonth } from "@/lib/months";
import { showToast } from "@/lib/toast";
import { Button, Help, Pill } from "@/lib/ui";

/** `payday`: the first day of the next cycle. */
export function ForecastCard({ today, payday }: { today: string; payday: string }) {
	const forecast = useQuery(api.balances.forecast, { today });
	const move = useMutation(api.cycles.move);
	const { save, saving, error } = useSave();
	// Quipu Gratis, or nothing runs out.
	if (!forecast) return null;
	const { envelope, endsOn, moveCents } = forecast;
	const other = envelope === "needs" ? "wants" : "needs";
	const label = ENVELOPE_LABELS[envelope];
	// Whole soles: «S/ 80».
	const soles = `S/ ${formatCents(moveCents).slice(0, -3)}`;

	function give() {
		void save(async () => {
			await move({ to: envelope, amountCents: moveCents });
			showToast(`Moviste ${soles} a ${label}`, async () => {
				await requireConnection();
				await move({ to: other, amountCents: moveCents });
			});
		});
	}

	return (
		<View className="mt-[22px] rounded-[22px] bg-warm p-[18px]">
			<View className="mb-2 flex-row">
				<Pill tone="warn" icon="bell">
					Aviso
				</Pill>
			</View>
			<Text className="mb-1.5 font-display text-[19px] leading-6 text-foreground">
				{label} se acaba el {Number(endsOn.slice(8))}
			</Text>
			<Text className="font-sans text-sm leading-5 text-foreground-soft">
				A tu ritmo de estos días. Tu cobro es el {dayMonth(payday)}.
				{moveCents
					? ` ${ENVELOPE_LABELS[other]} puede darle ${soles} sin quedarse ${other === "needs" ? "corta" : "corto"}.`
					: ""}
			</Text>
			{moveCents ? (
				<View className="mt-3.5">
					<Button
						label={`Mover ${soles} a ${label}`}
						variant="small"
						waiting={saving}
						onPress={give}
					/>
				</View>
			) : null}
			{error ? (
				<View className="mt-2">
					<Help warn>{error}</Help>
				</View>
			) : null}
		</View>
	);
}
