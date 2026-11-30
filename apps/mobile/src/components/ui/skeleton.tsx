import { View } from "react-native";

/** Block that holds the shape of content while it loads. Static on purpose: no shimmer, so reduce motion changes nothing. */
export function Skeleton({ className }: { className: string }) {
	return <View className={`rounded-2xl bg-muted ${className}`} />;
}

/** A part of a screen while it loads (P1): its blocks one under the other, read as «Cargando». */
export function SkeletonGroup({ className, blocks }: { className: string; blocks: string[] }) {
	return (
		<View accessibilityLabel="Cargando" accessibilityState={{ busy: true }} className={className}>
			{blocks.map((block, index) => (
				<Skeleton key={index} className={block} />
			))}
		</View>
	);
}
