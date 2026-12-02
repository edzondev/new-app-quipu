import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";

type Action = { label: string; onPress: () => void };

/** Consent and «blocked»: the numbered lines, what Quipu reads, the restricted-settings note and two ways out. */
export function PermissionStep({
	title,
	lines,
	primary,
	secondary,
}: {
	title: string;
	lines: string[];
	primary: Action;
	secondary: Action;
}) {
	return (
		<View>
			<Text className="text-2xl font-semibold text-foreground">{title}</Text>
			<View className="mt-5 gap-3">
				{lines.map((line, index) => (
					<View key={line} className="flex-row gap-3">
						<Text className="font-mono text-[13px] text-muted-foreground">0{index + 1}</Text>
						<Text className="flex-1 text-[15px] text-foreground">{line}</Text>
					</View>
				))}
			</View>
			<View className="mt-6 rounded-2xl border border-border px-4 py-3">
				<Text className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
					Qué lee Quipu
				</Text>
				<Text className="mt-2 text-[15px] text-foreground">
					Quipu lee el texto de los avisos de los bancos que elijas, en tu teléfono, solo para sacar
					el monto y el comercio. No guarda ese texto ni lo envía a ningún lado.
				</Text>
				<Text className="mt-2 text-[15px] text-foreground">
					Lo usamos solo para proponerte gastos e ingresos. No se comparte con nadie.
				</Text>
			</View>
			<Text className="mt-4 text-[13px] text-muted-foreground">
				Si instalaste Quipu por un enlace, Android puede bloquear este permiso. En la ficha de la
				app, abre el menú ⋮ y toca «Permitir ajustes restringidos».
			</Text>
			<View className="mt-6 gap-3">
				<Button {...primary} />
				<Button {...secondary} variant="secondary" />
			</View>
		</View>
	);
}
