// Ajustes › Reglas: what the person said once and Quipu applies each time. They are created by
// saying or typing them; here they are only removed.
import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { type ErrorBoundaryProps, router } from "expo-router";
import { ScrollView, View } from "react-native";
import { ENVELOPE_LABELS } from "@/lib/budget";
import { requireConnection, useSave } from "@/lib/form";
import { Icon } from "@/lib/icons";
import { showToast } from "@/lib/toast";
import {
	Dot,
	Empty,
	Group,
	Help,
	Lead,
	LoadError,
	Loading,
	RowName,
	RowSub,
	Strong,
	Tap,
	Title,
	Toast,
	TopBar,
} from "@/lib/ui";

type Rule = FunctionReturnType<typeof api.rules.list>[number];

function back() {
	if (router.canGoBack()) router.back();
	else router.replace("/settings");
}

export function RulesScreen() {
	const rules = useQuery(api.rules.list);
	const plus = useQuery(api.plus.status);
	const remove = useMutation(api.rules.remove);
	const add = useMutation(api.rules.add);
	const { save, error } = useSave();

	function removeRule({ id, match, note, envelope }: Rule) {
		void save(async () => {
			await remove({ id });
			showToast(`Quitaste la regla de ${match}`, async () => {
				await requireConnection();
				await add({ match, note, envelope });
			});
		});
	}

	return (
		<View className="flex-1 bg-background pt-safe">
			<TopBar onBack={back} />
			<ScrollView contentContainerClassName="px-6 pt-1 pb-24">
				<Title>Reglas</Title>
				<Lead>Cuando lo digas o escribas, lo anotamos así.</Lead>
				{rules === undefined ? (
					<Loading />
				) : rules.length === 0 ? (
					<View className="mt-3">
						<Empty>
							Aún no tienes reglas. Di o escribe, por ejemplo:{" "}
							<Strong>«Tambo siempre en gustos»</Strong>.
						</Empty>
					</View>
				) : (
					<>
						<View className="mt-3">
							<Group>
								{rules.map((rule) => (
									<RuleRow key={rule.id} rule={rule} onRemove={() => removeRule(rule)} />
								))}
							</Group>
						</View>
						{error ? (
							<View className="mt-2">
								<Help warn>{error}</Help>
							</View>
						) : null}
						<View className="mt-3.5 gap-1">
							<Help>
								Para crear otra, dila o escríbela. Por ejemplo: «Starbucks siempre en gustos».
							</Help>
							{plus === null ? <Help>En Gratis guardas hasta 2 reglas.</Help> : null}
						</View>
					</>
				)}
			</ScrollView>
			<Toast place="screen" />
		</View>
	);
}

/** What is said, and how it is noted: «Mercado · Necesidades». */
function RuleRow({ rule, onRemove }: { rule: Rule; onRemove: () => void }) {
	const envelope = ENVELOPE_LABELS[rule.envelope];
	return (
		<View className="min-h-[60px] flex-row items-center justify-between gap-3 py-2">
			<View className="min-w-0 flex-1 gap-1">
				<RowName>{rule.match}</RowName>
				<View className="flex-row items-center gap-2">
					<Dot envelope={rule.envelope} />
					<RowSub>{rule.note ? `${rule.note} · ${envelope}` : envelope}</RowSub>
				</View>
			</View>
			<Tap
				className="-mr-2.5"
				box="size-11 items-center justify-center rounded-full"
				pressedBox="size-11 items-center justify-center rounded-full bg-muted"
				scale={0.92}
				label={`Quitar la regla ${rule.match}`}
				onPress={onRemove}
			>
				<Icon name="close" size={20} colorClassName="accent-muted-foreground" />
			</Tap>
		</View>
	);
}

export function RulesErrorBoundary({ retry }: ErrorBoundaryProps) {
	return <LoadError message="No pudimos cargar tus reglas." retry={retry} />;
}
