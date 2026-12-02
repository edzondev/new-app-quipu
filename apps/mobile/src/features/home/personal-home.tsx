import { useSuspenseQueries } from "@tanstack/react-query";
import Animated from "react-native-reanimated";
import { enterAt } from "@/lib/motion";
import { CloseNotice } from "./close-notice";
import { SpaceHome } from "./space-home";
import { spaceHomeQueries, useOpenSpace } from "./use-space-home";

/** Inicio's personal content. Its data lives here, so a failure remounts only this part. */
export function PersonalHome({ today }: { today: string }) {
	const closed = useOpenSpace("personal", today);
	const [{ data: home }, { data: commitments }] = useSuspenseQueries({
		queries: spaceHomeQueries("personal", today),
	});

	// The skeleton leaves at once: fading it out would keep both in the layout for a moment.
	return (
		<>
			{closed ? (
				<Animated.View entering={enterAt(0)}>
					<CloseNotice closed={closed} />
				</Animated.View>
			) : null}
			<SpaceHome home={home} items={commitments.items} today={today} />
		</>
	);
}
