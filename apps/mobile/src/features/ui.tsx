import { formatCents } from "@quipu/backend/shared/budget";
import { Component, type ReactNode } from "react";
import {
	ActivityIndicator,
	Image,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
	useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export const paper = "#FAF7F1",
	ink = "#1D1610",
	clay = "#B54D26",
	muted = "#6D645D",
	amber = "#966626",
	track = "#EFE9DF",
	card = "#FFFDF9";
export const colors = { needs: "#40617D", wants: "#BE6438", savings: "#36705C" };
export const envelopes = ["needs", "wants", "savings"] as const;
export const styles = StyleSheet.create({
	row: { flexDirection: "row", alignItems: "center", gap: 10 },
	center: { alignItems: "center", justifyContent: "center" },
	title: {
		fontFamily: "Fraunces400",
		fontSize: 38,
		lineHeight: 44,
		letterSpacing: -0.38,
		color: ink,
		marginTop: 22,
	},
	sub: { fontFamily: "Manrope500", fontSize: 14.5, lineHeight: 22, color: muted, marginTop: 8 },
	hint: { fontFamily: "Manrope500", fontSize: 12.5, lineHeight: 20, color: muted },
	label: {
		fontFamily: "Manrope700",
		fontSize: 11,
		color: muted,
		letterSpacing: 1.54,
		textTransform: "uppercase",
	},
	text: { fontFamily: "Manrope600", fontSize: 15.5, color: ink },
	mono: { fontFamily: "IBMPlexMono400", color: ink, fontSize: 15.5, includeFontPadding: false },
	field: {
		backgroundColor: card,
		color: ink,
		height: 60,
		fontFamily: "Manrope500",
		fontSize: 18,
		borderRadius: 20,
		paddingHorizontal: 20,
		borderWidth: 1,
		borderColor: "#1D161038",
	},
	action: {
		minHeight: 56,
		borderRadius: 28,
		paddingHorizontal: 18,
		backgroundColor: clay,
		boxShadow: "0 10px 20px -12px #94401FB3",
	},
	dot: { width: 8, height: 8, borderRadius: 4 },
});

const icons = {
	logo: require("../../assets/mira/logo.png"),
	check: require("../../assets/mira/check.png"),
	next: require("../../assets/mira/next.png"),
	keyboard: require("../../assets/mira/keyboard.png"),
	mic: require("../../assets/mira/mic.png"),
	pen: require("../../assets/mira/pen.png"),
	close: require("../../assets/mira/close.png"),
	info: require("../../assets/mira/info.png"),
	arrow: require("../../assets/mira/arrow.png"),
	home: require("../../assets/mira/home.png"),
	movements: require("../../assets/mira/movements.png"),
	savings: require("../../assets/mira/savings.png"),
	settings: require("../../assets/mira/settings.png"),
};
export type IconName = keyof typeof icons;
export function Icon({
	name,
	size = 24,
	color,
}: {
	name: IconName;
	size?: number;
	color?: string;
}) {
	return (
		<Image
			accessible={false}
			source={icons[name]}
			style={{ width: size, height: size, tintColor: color }}
		/>
	);
}

export function Screen({ children }: { children: ReactNode }) {
	return (
		<SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
			<ScrollView
				keyboardShouldPersistTaps="handled"
				contentContainerStyle={{
					flexGrow: 1,
					paddingHorizontal: 24,
					paddingTop: 20,
					paddingBottom: 20,
				}}
			>
				{children}
			</ScrollView>
		</SafeAreaView>
	);
}
export function TitleScreen({ title }: { title: string }) {
	return (
		<Screen>
			<Text style={styles.title}>{title}</Text>
		</Screen>
	);
}
type ActionProps = { title: string; onPress: () => void; disabled?: boolean };
export function Button({
	title,
	onPress,
	disabled,
	secondary = false,
	mic = false,
}: ActionProps & { secondary?: boolean; mic?: boolean }) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={title === "Hablar" ? "Hablar para registrar" : title}
			disabled={disabled}
			onPress={onPress}
			style={({ pressed }) => [
				styles.row,
				styles.center,
				styles.action,
				title === "Hablar" && {
					paddingLeft: 20,
					paddingRight: 24,
					backgroundImage:
						"radial-gradient(120% 140% at 30% 20%, #D27450 0%, #B54D26 52%, #943F1F 100%)",
				},
				secondary && { backgroundColor: track, boxShadow: [] },
				{ opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
			]}
		>
			{mic && <Icon name="mic" size={secondary ? 22 : 24} color={secondary ? ink : "#fff"} />}
			<Text
				style={[
					styles.text,
					{
						color: secondary ? ink : "#fff",
						fontSize: secondary ? 15 : 16,
						flexShrink: 1,
						textAlign: "center",
					},
				]}
			>
				{title}
			</Text>
		</Pressable>
	);
}
export function LinkButton({ title, onPress, disabled }: ActionProps) {
	return (
		<Pressable
			accessibilityRole="button"
			disabled={disabled}
			onPress={onPress}
			style={[styles.center, { minHeight: 48, paddingHorizontal: 10 }]}
		>
			<Text style={[styles.text, { fontSize: 14.5, color: disabled ? muted : ink }]}>{title}</Text>
		</Pressable>
	);
}
export function RoundButton({
	name,
	title,
	onPress,
	raised = false,
}: { name: IconName; raised?: boolean } & ActionProps) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={title}
			onPress={onPress}
			style={[
				styles.center,
				{ width: 48, height: 48, borderRadius: 24, backgroundColor: raised ? card : track },
				raised && { boxShadow: "0 3px 10px #281C1226" },
			]}
		>
			<Icon name={name} color={ink} />
		</Pressable>
	);
}
export function Warning({ message }: { message?: string }) {
	return message ? (
		<Text accessibilityLiveRegion="polite" style={[styles.sub, { color: amber }]}>
			{message}
		</Text>
	) : null;
}
export function Hero({ cents, edit = false }: { cents: number | null; edit?: boolean }) {
	const [whole, decimal] = formatCents(cents ?? 0).split(".");
	const { width } = useWindowDimensions();
	const size = Math.min(88, (width - 158 - (edit ? 46 : 0)) / (whole.length * 0.56));
	return (
		<View style={{ flexDirection: "row", alignItems: "flex-start" }}>
			<Text style={[styles.mono, { fontSize: 22, color: muted, marginTop: 12, marginRight: 6 }]}>
				S/
			</Text>
			<Text
				style={[
					styles.mono,
					{ fontSize: size, letterSpacing: -size * 0.055, color: cents === null ? muted : ink },
				]}
			>
				{whole}
			</Text>
			<Text
				style={[
					styles.mono,
					{
						fontSize: Math.min(34, size * 0.65),
						color: cents === null ? muted : "#8F857C",
						marginTop: 10,
						marginLeft: 4,
					},
				]}
			>
				.{decimal}
			</Text>
			{edit && (
				<View
					style={[
						styles.center,
						{
							backgroundColor: "#F4EEE5",
							width: 36,
							height: 36,
							borderRadius: 18,
							alignSelf: "center",
							marginLeft: 10,
						},
					]}
				>
					<Icon name="pen" size={18} />
				</View>
			)}
		</View>
	);
}
export function Loading() {
	return (
		<View style={[styles.center, { flex: 1, backgroundColor: paper }]}>
			<ActivityIndicator accessibilityLabel="Cargando" color={clay} />
		</View>
	);
}
export function Failure({ retry }: { retry: () => void }) {
	return (
		<Screen>
			<View className="flex-1 justify-center gap-5">
				<Warning message="Algo salió mal. Inténtalo otra vez." />
				<Button title="Intentar de nuevo" onPress={retry} />
			</View>
		</Screen>
	);
}
export class QueryBoundary extends Component<{ children: ReactNode }> {
	state = { failed: false };
	static getDerivedStateFromError() {
		return { failed: true };
	}
	render() {
		return this.state.failed ? (
			<Failure retry={() => this.setState({ failed: false })} />
		) : (
			this.props.children
		);
	}
}
