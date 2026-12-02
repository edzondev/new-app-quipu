import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { FieldError } from "@/components/ui/field";
import { ListRow } from "@/components/ui/list-row";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { SectionLabel } from "@/components/ui/section-label";
import { cycleRowValue } from "@/features/cycle/cycle-days";
import { DEFAULT_SPACE_NAME } from "@/features/household/invite";
import type { Household } from "@/features/household/space";
import { readError } from "@/lib/read-error";
import { useSingleFlight } from "@/lib/use-single-flight";
import { ConfirmSheet } from "./confirm-sheet";
import { CycleRows } from "./cycle-rows";
import { NameForm } from "./name-form";
import { SpaceMembers } from "./space-members";

type SpaceSheet = "name" | "leave";

/** L1c and J18a: Nuestro espacio, with real data. Only shown once the household exists. */
export function SpaceGroup({ household }: { household: Household }) {
	const { data: profile } = useQuery(convexQuery(api.profiles.myProfile, {}));
	const myName = profile?.name ?? "";
	const [sheet, setSheet] = useState<SpaceSheet | null>(null);
	const rename = useMutation({ mutationFn: useConvexMutation(api.household.rename) });
	const leave = useMutation({ mutationFn: useConvexMutation(api.household.leaveHousehold) });
	const leaveOnce = useSingleFlight(leave.mutateAsync);
	const { name, partnerName, plus } = household;
	const error = rename.error ?? leave.error;
	const close = () => setSheet(null);

	async function confirmLeave() {
		close();
		if (await leaveOnce({})) router.back();
	}

	return (
		<View>
			<View className="mt-8">
				<SectionLabel>Nuestro espacio</SectionLabel>
			</View>
			<ListRow
				label="Nombre"
				value={name ?? DEFAULT_SPACE_NAME}
				onPress={() => (plus.active ? setSheet("name") : router.push("/plus?feature=space"))}
				testID="settings-space-name"
			/>
			<SpaceMembers household={household} myName={myName} />
			<View className="mt-8">
				<SectionLabel>Ciclo del espacio</SectionLabel>
			</View>
			<LoadBoundary
				message="No pudimos cargar el ciclo del espacio."
				fallback={
					<>
						<ListRow label="Ciclo" value={cycleRowValue(household.cycle)} />
						<ListRow label="Reparto" />
					</>
				}
			>
				<CycleRows
					space="household"
					cycle={household.cycle}
					nextCycle={null}
					locked={!plus.active}
				/>
			</LoadBoundary>
			<Text className="mt-3 text-[13px] text-muted-foreground">
				Los dos pueden cambiar el nombre, el ciclo y el reparto del espacio.
			</Text>
			<FieldError>{error ? readError(error) : null}</FieldError>
			{/* Apart from the rest, so it is not tapped by mistake. */}
			{partnerName !== null ? (
				<View className="mt-8">
					<ListRow
						label="Salir del espacio"
						warning
						chevron={false}
						onPress={() => setSheet("leave")}
						testID="settings-space-leave"
					/>
				</View>
			) : null}

			<BottomSheet isPresented={sheet === "name"} onDismiss={close}>
				<NameForm
					name={name}
					partnerName={partnerName}
					myName={myName}
					onSave={(next) => rename.mutate({ name: next ?? DEFAULT_SPACE_NAME })}
					onClose={close}
				/>
			</BottomSheet>
			<ConfirmSheet
				isPresented={sheet === "leave"}
				onDismiss={close}
				title="¿Salir de Nuestro espacio?"
				body={`Dejarás de verlo. El historial y el fondo se quedan con ${partnerName}. Quipu no mueve dinero: lo del fondo acuérdenlo entre ustedes.`}
				confirmLabel="Salir"
				confirmVariant="warning"
				confirmTestID="settings-space-leave-confirm"
				cancelTestID="settings-space-leave-cancel"
				onConfirm={() => void confirmLeave()}
			/>
		</View>
	);
}
