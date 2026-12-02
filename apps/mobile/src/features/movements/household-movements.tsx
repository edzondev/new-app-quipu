import { useState } from "react";
import { View } from "react-native";
import { Segmented } from "@/components/ui/segmented";
import { ActivityView } from "./activity-view";
import { MovementsView } from "./movements-view";

const VIEWS = ["Movimientos", "Actividad"] as const;

/** Nuestro espacio has a second view, J15. It lives here: leaving the space goes back to Movimientos. */
export function HouseholdMovements({ today }: { today: string }) {
	const [view, setView] = useState(0);

	return (
		<>
			<View className="mt-3.5">
				<Segmented
					options={VIEWS}
					selectedIndex={view}
					onChange={setView}
					optionTestIDs={["movements-view-movements", "movements-view-activity"]}
				/>
			</View>
			{view === 0 ? (
				<MovementsView space="household" today={today} />
			) : (
				<ActivityView today={today} />
			)}
		</>
	);
}
