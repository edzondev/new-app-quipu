import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { extractCode } from "@quipu/backend/shared/household";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { TextField } from "@/components/ui/text-field";
import { readError } from "@/lib/read-error";
import { useSingleFlight } from "@/lib/use-single-flight";
import { isInviteExpired, joinReasonText } from "./invite";

const CODE_LENGTH = 6;

// The sheet unmounts its content when it closes: each opening starts with an empty code.
export function JoinForm({
	replaceEmpty,
	onClose,
}: {
	replaceEmpty: boolean;
	onClose: () => void;
}) {
	const [code, setCode] = useState("");
	// When the code was typed: the preview compares the invite's end with it (a query does not rerun with time).
	const [typedAt, setTypedAt] = useState(Date.now);
	const { data: info } = useQuery(
		convexQuery(api.household.inviteInfo, code.length === CODE_LENGTH ? { code } : "skip"),
	);
	const joinHousehold = useConvexMutation(api.household.joinHousehold);
	const join = useMutation({
		mutationFn: () => joinHousehold({ code, replaceEmpty }),
		// hasHousehold turns true and the space shows by itself (J7): nothing to navigate.
		onSuccess: (result) => {
			if (result.ok) onClose();
		},
	});
	const joinOnce = useSingleFlight(join.mutateAsync);
	const inviter = info?.inviterName ?? "tu pareja";
	const reason = join.data && !join.data.ok ? join.data.reason : null;
	const message = reason
		? joinReasonText(reason, inviter)
		: join.error
			? readError(join.error)
			: null;

	return (
		<View>
			<Text className="text-3xl leading-9 font-semibold text-foreground">¿Tienes un código?</Text>
			<Text className="mt-2 text-sm text-muted-foreground">
				Te lo pasó tu pareja. Son 6 letras y números.
			</Text>
			<Text className="mt-5 text-xs text-muted-foreground">Código</Text>
			<TextField
				value={code}
				// A pasted link works too: only its code stays.
				onChangeText={(text) => {
					setCode(extractCode(text).slice(0, CODE_LENGTH));
					setTypedAt(Date.now());
					join.reset();
				}}
				autoCapitalize="characters"
				autoCorrect={false}
				autoComplete="off"
				autoFocus
				accessibilityLabel="Código"
				testID="household-join-code"
			/>
			{info && !isInviteExpired(info.expiresAt, typedAt) ? (
				<Text className="mt-3 text-[15px] font-semibold text-foreground" numberOfLines={2}>
					{info.inviterName} te invitó a su espacio
				</Text>
			) : null}
			<FieldError>{message}</FieldError>
			<View className="mt-5">
				<Button
					label={replaceEmpty ? "Borrar el mío y unirme" : "Unirme"}
					variant={replaceEmpty ? "warning" : "primary"}
					disabled={code.length !== CODE_LENGTH}
					loading={join.isPending}
					onPress={() => void joinOnce(undefined)}
					testID="household-join-submit"
				/>
			</View>
		</View>
	);
}
