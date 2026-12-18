import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { Logout } from "reicon-react-native/icons/Logout";
import { Trash } from "reicon-react-native/icons/Trash";
import { withUniwind } from "uniwind";
import { authClient } from "@/lib/auth-client";
import { useOneAtATime } from "@/lib/form";
import { Button, ErrorText, ScreenTitle, Sheet } from "@/lib/ui";
import { getAuthErrorMessage } from "./sign-in-rules";

const LogoutIcon = withUniwind(Logout);
const TrashIcon = withUniwind(Trash);

const PRIVACY_URL = "https://quipu-finance.app/privacidad";

/** The error message for closing the session, or null when it closed. */
async function signOut() {
	try {
		const { error } = await authClient.signOut();
		return error ? getAuthErrorMessage(error) : null;
	} catch {
		// The call rejected instead of answering (no network).
		return getAuthErrorMessage(null);
	}
}

/**
 * AF: who is signed in, «Cerrar sesión», «Eliminar cuenta» (AK asks first) and «Privacidad». Once
 * the session closes or the account is gone, the root stack goes to Entrar and this screen is gone.
 */
export function SettingsScreen() {
	const profile = useQuery(api.profiles.myProfile);
	const deleteAccount = useMutation(api.accountDeletion.deleteAccount);
	const [signOutError, setSignOutError] = useState<string | null>(null);
	const [confirming, setConfirming] = useState(false);
	const [deleteError, setDeleteError] = useState<string | null>(null);
	const [deleting, setDeleting] = useState(false);
	const name = profile?.name ?? "";

	const leave = useOneAtATime(async () => setSignOutError(await signOut()));
	const erase = useOneAtATime(async () => {
		setDeleteError(null);
		setDeleting(true);
		try {
			await deleteAccount({});
		} catch {
			setDeleting(false);
			setDeleteError(getAuthErrorMessage(null));
			return;
		}
		// The server already ended every session; this forgets the one stored on the phone.
		void signOut();
	});

	return (
		<View className="flex-1 bg-background pt-safe">
			<ScrollView contentContainerClassName="px-6 pb-6">
				<ScreenTitle>Ajustes</ScreenTitle>
				<View className="mb-2 flex-row items-center gap-3.5">
					<View className="size-[52px] items-center justify-center rounded-full bg-peach">
						<Text className="font-display-medium text-[22px] text-primary">
							{name.charAt(0).toUpperCase()}
						</Text>
					</View>
					<View className="min-w-0 flex-1">
						<Text className="font-sans text-base text-foreground" numberOfLines={1}>
							{name}
						</Text>
						<Text className="font-sans text-[13px] text-muted-foreground" numberOfLines={1}>
							{profile?.email}
						</Text>
					</View>
				</View>
				<Pressable
					className="min-h-[46px] flex-row items-center gap-3 py-0.5 active:bg-press"
					accessibilityRole="button"
					onPress={leave}
				>
					<LogoutIcon size={20} colorClassName="accent-warning-foreground" />
					<Text className="font-sans text-[15px] text-warning-foreground">Cerrar sesión</Text>
				</Pressable>
				{signOutError ? <ErrorText>{signOutError}</ErrorText> : null}
				<Pressable
					className="min-h-[46px] flex-row items-center gap-3 py-0.5 active:bg-press"
					accessibilityRole="button"
					onPress={() => {
						setDeleteError(null);
						setConfirming(true);
					}}
				>
					<TrashIcon size={20} colorClassName="accent-warning-foreground" />
					<Text className="font-sans text-[15px] text-warning-foreground">Eliminar cuenta</Text>
				</Pressable>
				<Pressable
					className="mt-1.5 min-h-6 justify-center self-start"
					accessibilityRole="link"
					onPress={() => void Linking.openURL(PRIVACY_URL)}
				>
					<Text className="font-sans text-xs text-muted-foreground">Privacidad</Text>
				</Pressable>
			</ScrollView>
			<Sheet isPresented={confirming} onDismiss={() => setConfirming(false)}>
				<Text className="mt-1 mb-1.5 font-display text-[25px] leading-[30px] text-foreground">
					¿Eliminar tu cuenta?
				</Text>
				<Text className="font-sans text-[15px] leading-[22px] text-muted-foreground">
					Se borra todo. No se puede deshacer.
				</Text>
				{deleteError ? (
					<View className="mt-3">
						<ErrorText>{deleteError}</ErrorText>
					</View>
				) : null}
				<View className="mt-4.5 gap-1">
					<Button
						label="Eliminar mi cuenta"
						variant="warning"
						disabled={deleting}
						onPress={erase}
					/>
					<Button
						label="Cancelar"
						variant="text"
						disabled={deleting}
						onPress={() => setConfirming(false)}
					/>
				</View>
			</Sheet>
		</View>
	);
}
