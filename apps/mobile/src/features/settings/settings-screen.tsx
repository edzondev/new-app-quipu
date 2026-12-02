import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { runsAtFor } from "@quipu/backend/shared/deletion";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Linking, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ArrowUpRightSquare from "reicon-react-native/icons/ArrowUpRightSquare";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { ListRow } from "@/components/ui/list-row";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { ScreenHeader } from "@/components/ui/screen-header";
import { SectionLabel } from "@/components/ui/section-label";
import { Skeleton } from "@/components/ui/skeleton";
import { cycleRowValue } from "@/features/cycle/cycle-days";
import { useLimaDate } from "@/features/cycle/use-lima-date";
import { limaDay } from "@/features/household/invite";
import { authClient } from "@/lib/auth-client";
import { useThemeColor } from "@/lib/use-theme-color";
import { Appearance } from "./appearance";
import { ConfirmSheet } from "./confirm-sheet";
import { CycleRows } from "./cycle-rows";
import { DeleteContent } from "./delete-content";
import { deletionLines } from "./deletion";
import { DetectionRow } from "./detection-row";
import { PRIVACY_URL, TERMS_URL } from "./links";
import { PlanRow } from "./plan-row";
import { ProfileHeader } from "./profile-header";
import { ReminderRow } from "./reminder-row";
import { SettingsGroup } from "./settings-group";
import { SpaceGroup } from "./space-group";
import { signOut } from "./sign-out";

type Sheet = "signOut" | "delete";

export function SettingsScreen() {
	const insets = useSafeAreaInsets();
	const today = useLimaDate();
	const [sheet, setSheet] = useState<Sheet | null>(null);
	const { data: profile } = useQuery(convexQuery(api.profiles.myProfile, {}));
	const { data: household } = useQuery(convexQuery(api.household.get, {}));
	const { data: status } = useQuery(convexQuery(api.billing.status, {}));
	const email = authClient.useSession().data?.user.email ?? "";
	const muted = useThemeColor("--color-muted-foreground");
	const external = <ArrowUpRightSquare size={18} color={muted} />;
	const close = () => setSheet(null);
	function leave() {
		close();
		void signOut();
	}
	// A warning before deleting the account: it waits for the real plan instead of assuming one.
	const deletion =
		profile && status
			? deletionLines({ space: household ?? null, plusHistory: profile.plusHistory, status, today })
			: null;

	return (
		<View className="flex-1 bg-background">
			<ScrollView
				contentContainerClassName="px-6"
				contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 24 }}
			>
				<ScreenHeader title="Ajustes" />
				<ProfileHeader name={profile?.name ?? ""} email={email} />

				<View className="mt-8">
					<SectionLabel>Apariencia</SectionLabel>
				</View>
				<View className="mt-2">
					<Appearance />
				</View>

				{profile?.plan ? (
					<SettingsGroup title="Tu ciclo">
						<LoadBoundary
							message="No pudimos cargar tu ciclo."
							fallback={
								<>
									<ListRow label="Ciclo" value={cycleRowValue(profile.plan)} />
									<ListRow label="Reparto" />
								</>
							}
						>
							<CycleRows
								space="personal"
								cycle={profile.plan}
								nextCycle={profile.nextPlan}
								locked={false}
							/>
						</LoadBoundary>
					</SettingsGroup>
				) : null}

				{household ? <SpaceGroup household={household} /> : null}

				{Platform.OS === "android" ? (
					<SettingsGroup title="Celular">
						<DetectionRow onOpen={() => router.push("/detection")} />
						<ReminderRow />
					</SettingsGroup>
				) : null}

				<SettingsGroup title="Suscripción">
					<LoadBoundary
						message="No pudimos cargar tu plan."
						fallback={<ListRow label="Tu plan" right={<Skeleton className="h-4 w-32" />} />}
					>
						<PlanRow today={today} />
					</LoadBoundary>
				</SettingsGroup>

				<SettingsGroup title="Sesión">
					<ListRow
						label="Cerrar sesión"
						testID="settings-sign-out"
						onPress={() => setSheet("signOut")}
					/>
				</SettingsGroup>

				<SettingsGroup title="Legal">
					<ListRow
						label="Política de privacidad"
						right={external}
						onPress={() => void Linking.openURL(PRIVACY_URL)}
					/>
					<ListRow
						label="Términos y condiciones"
						right={external}
						onPress={() => void Linking.openURL(TERMS_URL)}
					/>
				</SettingsGroup>

				<View className="mt-8">
					<ListRow
						label="Eliminar cuenta"
						warning
						chevron={false}
						onPress={() => setSheet("delete")}
						testID="settings-delete-account"
					/>
				</View>
			</ScrollView>

			<ConfirmSheet
				isPresented={sheet === "signOut"}
				onDismiss={close}
				title="¿Cerrar sesión?"
				confirmTestID="signout-confirm"
				cancelTestID="signout-cancel"
				confirmLabel="Cerrar sesión"
				onConfirm={leave}
			/>
			{deletion ? (
				<BottomSheet isPresented={sheet === "delete"} onDismiss={close}>
					<DeleteContent
						email={email}
						date={limaDay(runsAtFor(today))}
						{...deletion}
						onClose={close}
					/>
				</BottomSheet>
			) : null}
		</View>
	);
}
