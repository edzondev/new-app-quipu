import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { extractCode } from "@quipu/backend/shared/household";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Share, Text, View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { TextField } from "@/components/ui/text-field";
import { PlusSheet } from "@/features/plus/plus-sheet";
import { readError } from "@/lib/read-error";
import { useSingleFlight } from "@/lib/use-single-flight";
import { inviteMessage, isInviteExpired, joinReasonText } from "./invite";

const CODE_LENGTH = 6;

/** J2: the phone's own share menu. Cancelling it leaves the invite as it is (J3). */
function shareInvite(name: string, code: string) {
	return Share.share({ message: inviteMessage(name, code) });
}

/** Makes a code (creating the household or a new invite) and shares it at once. */
function useShareInvite(name: string, create: () => Promise<{ code: string }>) {
	const mutation = useMutation({ mutationFn: create });
	const share = useSingleFlight(async () => {
		const { code } = await mutation.mutateAsync();
		await shareInvite(name, code);
	});

	return {
		share: () => void share(undefined),
		pending: mutation.isPending,
		error: mutation.error ? readError(mutation.error) : null,
	};
}

/** «Volver a enviar invitación»: a new code for the household. The old one stops working. */
export function useSendInvite(name: string) {
	const createInvite = useConvexMutation(api.household.createInvite);
	return useShareInvite(name, () => createInvite({}));
}

// The sheet unmounts its content when it closes: each opening starts with an empty code.
function JoinForm({ replaceEmpty, onClose }: { replaceEmpty: boolean; onClose: () => void }) {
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

/**
 * «Tengo un código» and its sheet. From J1 it joins; from J3, with an empty household of one's own,
 * it deletes that one first (`replaceEmpty`).
 */
export function JoinButton({ replaceEmpty = false }: { replaceEmpty?: boolean }) {
	const [open, setOpen] = useState(false);
	const close = () => setOpen(false);

	return (
		<>
			<Button
				label="Tengo un código"
				variant="secondary"
				onPress={() => setOpen(true)}
				testID="household-join-open"
			/>
			<BottomSheet isPresented={open} onDismiss={close}>
				<JoinForm replaceEmpty={replaceEmpty} onClose={close} />
			</BottomSheet>
		</>
	);
}

/** J1: Nuestro espacio before it exists. Inviting creates it; without Plus, the offer comes first. */
export function EmptyHousehold() {
	const { data: profile } = useQuery(convexQuery(api.profiles.myProfile, {}));
	const [offer, setOffer] = useState(false);
	const createHousehold = useConvexMutation(api.household.createHousehold);
	const {
		share: create,
		pending,
		error,
	} = useShareInvite(profile?.name ?? "", () => createHousehold({}));

	function invite() {
		if (profile?.hasPlus) create();
		else setOffer(true);
	}

	// The sheet closes by itself once Convex confirms Plus; closed before that, nothing is created.
	function closeOffer() {
		setOffer(false);
		if (profile?.hasPlus) create();
	}

	return (
		<View className="mt-6">
			<Text className="text-3xl leading-9 font-semibold text-foreground">
				Lleven juntos los gastos de la casa.
			</Text>
			<Text className="mt-3 text-sm text-muted-foreground">
				Un número del día para los dos. Tus sobres personales siguen siendo solo tuyos.
			</Text>
			<View className="mt-6 gap-2">
				<Button
					label="Invitar a tu pareja"
					loading={pending}
					onPress={invite}
					testID="household-invite"
				/>
				<JoinButton />
			</View>
			<FieldError>{error}</FieldError>
			<Text className="mt-3 text-[13px] text-muted-foreground">Solo 2 personas por espacio.</Text>
			<PlusSheet isPresented={offer} feature="space" onDismiss={closeOffer} />
		</View>
	);
}
