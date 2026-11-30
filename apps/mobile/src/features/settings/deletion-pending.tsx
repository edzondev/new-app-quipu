import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import type { PlusStatus } from "@quipu/backend/shared/billing";
import { useMutation, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { QuipuLogo } from "@/components/quipu-logo";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { limaDay } from "@/features/household/invite";
import { readError } from "@/lib/read-error";
import { useSingleFlight } from "@/lib/use-single-flight";
import { signOut } from "./sign-out";

/** Plus the store still charges for: deleting the account does not cancel it. «ending» is cancelled already. */
export function isStillCharged(status: PlusStatus) {
	return status.kind === "paid" || status.kind === "pastDue";
}

/**
 * L5c: while the deletion is pending the app shows only this, without tabs. Once cancelled,
 * myProfile drops deletionRunsAt and the tabs come back by themselves.
 */
export function DeletionPending({ runsAt }: { runsAt: number }) {
	const insets = useSafeAreaInsets();
	const { data: status } = useQuery(convexQuery(api.billing.status, {}));
	const cancel = useMutation({ mutationFn: useConvexMutation(api.accountDeletion.cancel) });
	const cancelOnce = useSingleFlight(cancel.mutateAsync);

	return (
		<View
			className="flex-1 bg-background px-6"
			style={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 12 }}
		>
			<View className="flex-row items-center gap-2">
				<QuipuLogo size={30} />
				<Text className="text-2xl font-semibold text-foreground">Quipu</Text>
			</View>

			<View className="flex-1 justify-center">
				<Text className="text-[36px] leading-[40px] font-semibold text-foreground">
					Tu cuenta se eliminará el {limaDay(runsAt)}
				</Text>
				<Text className="mt-3 text-sm text-muted-foreground">
					Si no haces nada, ese día borraremos todo.
				</Text>
			</View>

			<View className="gap-2">
				<View>
					<Button
						label={cancel.isPending ? "Cancelando…" : "Cancelar eliminación"}
						disabled={cancel.isPending}
						onPress={() => void cancelOnce({})}
						testID="delete-cancel-pending"
					/>
					<FieldError>
						{cancel.error
							? readError(cancel.error, "No pudimos cancelar. Intenta de nuevo.")
							: null}
					</FieldError>
				</View>
				<Button label="Cerrar sesión" variant="secondary" onPress={() => void signOut()} />
				{status && isStillCharged(status) ? (
					<Pressable
						accessibilityRole="button"
						onPress={() => router.push("/plan")}
						className="min-h-11 items-center justify-center self-center px-3 active:opacity-60"
					>
						<Text className="text-[14.5px] font-semibold text-primary">
							Administrar suscripción
						</Text>
					</Pressable>
				) : null}
			</View>
		</View>
	);
}
