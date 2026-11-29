import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useState } from "react";
import { AppState, Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { JoinButton, useSendInvite } from "./empty-household";
import { isInviteExpired, limaDay } from "./invite";

type Household = NonNullable<FunctionReturnType<typeof api.household.get>>;

// The invite can expire while the app is in the background: the clock is read again on coming back.
function useNowOnForeground() {
	const [now, setNow] = useState(() => Date.now());

	useEffect(() => {
		const subscription = AppState.addEventListener("change", (state) => {
			if (state === "active") setNow(Date.now());
		});
		return () => subscription.remove();
	}, []);

	return now;
}

/** J3: Nuestro espacio exists and the partner has not joined yet. */
export function InviteBlock({ household, name }: { household: Household; name: string }) {
	const now = useNowOnForeground();
	const { share, pending, error } = useSendInvite(name);
	const { invite, isOwner } = household;
	// Only who is alone can have an empty household of their own to swap for the partner's.
	const { data: isEmpty } = useQuery(convexQuery(api.household.isEmpty, isOwner ? {} : "skip"));
	const expired = invite !== null && isInviteExpired(invite.expiresAt, now);

	return (
		<View testID="household-invite-pending" className="rounded-2xl border border-border p-4">
			{invite ? (
				<>
					<View className="flex-row items-center gap-2.5">
						<View className="size-2 shrink-0 rounded-full bg-warning" />
						<Text className="min-w-0 flex-1 text-[15px] font-semibold text-foreground">
							{expired ? "La invitación venció." : "Invitación enviada"}
						</Text>
					</View>
					{expired ? null : (
						<Text className="mt-1.5 text-[13px] text-muted-foreground">
							Vence el {limaDay(invite.expiresAt)}. Cuando tu pareja entre, la verás aquí.
						</Text>
					)}
				</>
			) : null}
			{isOwner ? (
				<View className={invite ? "mt-4" : undefined}>
					<Button
						label={invite ? "Volver a enviar invitación" : "Invitar a tu pareja"}
						variant={invite ? "secondary" : "primary"}
						loading={pending}
						onPress={share}
						testID="household-invite-resend"
					/>
				</View>
			) : null}
			<FieldError>{error}</FieldError>
			{invite && !expired ? (
				<Text className="mt-3 text-[13px] text-muted-foreground">
					¿No abre el enlace? Pasa este código:{" "}
					<Text testID="household-invite-code" className="font-mono font-semibold text-foreground">
						{invite.code}
					</Text>
				</Text>
			) : null}
			{isEmpty ? (
				<View className="mt-3">
					<JoinButton replaceEmpty />
				</View>
			) : null}
		</View>
	);
}
