import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { ListRow } from "@/components/ui/list-row";
import type { Household } from "@/features/household/space";
import { limaDay } from "@/features/household/invite";
import { useSendInvite } from "@/features/household/use-share-invite";

/** You, and your partner: joined, or invited with a way to send the invitation again. */
export function SpaceMembers({ household, myName }: { household: Household; myName: string }) {
	const { share, pending, error } = useSendInvite(myName);
	const { partnerName, partnerJoinedAt, invite, isOwner } = household;

	return (
		<>
			<ListRow label={myName} sub="Tú" />
			{partnerName !== null ? (
				<ListRow
					label={
						partnerJoinedAt
							? `${partnerName} · se unió el ${limaDay(partnerJoinedAt)}`
							: partnerName
					}
				/>
			) : (
				<>
					<ListRow
						label="Tu pareja"
						sub={
							invite ? `Invitación pendiente · vence el ${limaDay(invite.expiresAt)}` : undefined
						}
					/>
					{isOwner ? (
						<View className="mt-3">
							<Button
								label="Volver a enviar invitación"
								variant="secondary"
								loading={pending}
								onPress={share}
								testID="settings-space-resend"
							/>
						</View>
					) : null}
					<FieldError>{error}</FieldError>
				</>
			)}
		</>
	);
}
