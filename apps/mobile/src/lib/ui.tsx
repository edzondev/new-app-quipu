// Pieces of the design that more than one feature uses.
import { BottomSheet, RNHostView } from "@expo/ui";
import { formatCents } from "@quipu/backend/shared/format";
import { ConvexError } from "convex/values";
import type { ReactNode } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { KeyboardAvoidingView as KeyboardControllerAvoidingView } from "react-native-keyboard-controller";
import { useResolveClassNames, withUniwind } from "uniwind";

// Android is edge-to-edge, so the system does not resize the window for the keyboard: this does it,
// also inside a Modal. Needs the KeyboardProvider of the root layout.
export const KeyboardAvoidingView = withUniwind(KeyboardControllerAvoidingView);

/** The message a mutation failed with: the server's own text, or a general one. */
export function errorText(caught: unknown): string {
	return caught instanceof ConvexError && typeof caught.data === "string"
		? caught.data
		: "No pudimos guardarlo. Inténtalo otra vez.";
}

/** The 30 px title of Movimientos, Ahorros and Ajustes. */
export function ScreenTitle({ children }: { children: ReactNode }) {
	return (
		<Text className="mt-2.5 mb-4.5 font-display text-[30px] leading-[35px] text-foreground">
			{children}
		</Text>
	);
}

/** The «Puedes gastar hoy» style label. */
export function Eyebrow({ children }: { children: ReactNode }) {
	return (
		<Text className="font-sans-semibold text-[11px] tracking-[1.5px] text-muted-foreground uppercase">
			{children}
		</Text>
	);
}

// Width from the sheet, height from the content. Fixed on mount, as RNHostView asks.
const MATCH_HEIGHT = { vertical: true };

/** A bottom sheet without a keyboard: one View inside RNHostView. */
export function Sheet({
	isPresented,
	onDismiss,
	children,
}: {
	isPresented: boolean;
	onDismiss: () => void;
	children: ReactNode;
}) {
	const { backgroundColor } = useResolveClassNames("bg-popover");
	return (
		<BottomSheet
			isPresented={isPresented}
			onDismiss={onDismiss}
			containerColor={backgroundColor}
			contentPadding={0}
		>
			<RNHostView matchContents={MATCH_HEIGHT}>
				<View className="bg-popover px-5 pt-1 pb-7.5">{children}</View>
			</RNHostView>
		</BottomSheet>
	);
}

// Whole class names per size (Uniwind only sees whole strings). Letter spacing is in px: Uniwind
// reads em against the root size, not the text's.
const AMOUNT_SIZES = {
	hero: {
		currency: "mt-3 mr-2.5 font-sans text-[21px] leading-none text-muted-foreground",
		whole: "font-sans text-[58px] leading-none tracking-[-2.3px] text-foreground tabular-nums",
		empty:
			"font-sans text-[58px] leading-none tracking-[-2.3px] text-muted-foreground tabular-nums",
		cents: "mt-1.5 font-sans text-[29px] leading-none text-muted-foreground tabular-nums",
	},
	sheet: {
		currency: "mt-2.5 mr-2 font-sans text-[19px] leading-none text-muted-foreground",
		whole: "font-sans text-[52px] leading-none tracking-[-2.1px] text-foreground tabular-nums",
		empty:
			"font-sans text-[52px] leading-none tracking-[-2.1px] text-muted-foreground tabular-nums",
		cents: "mt-1.5 font-sans text-[26px] leading-none text-muted-foreground tabular-nums",
	},
	small: {
		currency: "mt-2 mr-1.5 font-sans text-[14px] leading-none text-muted-foreground",
		whole: "font-sans text-[40px] leading-none tracking-[-1.6px] text-foreground tabular-nums",
		empty:
			"font-sans text-[40px] leading-none tracking-[-1.6px] text-muted-foreground tabular-nums",
		cents: "mt-1 font-sans text-[20px] leading-none text-muted-foreground tabular-nums",
	},
};

/** «S/ 68.59» with a small currency and small céntimos. An empty amount reads «S/ 0.00» in grey. */
export function AmountText({
	cents,
	size,
}: {
	cents: number | null;
	size: keyof typeof AMOUNT_SIZES;
}) {
	const [whole, fraction] = formatCents(cents ?? 0).split(".");
	const classes = AMOUNT_SIZES[size];
	return (
		<View className="flex-row items-start">
			<Text className={classes.currency}>S/</Text>
			<Text className={cents === null ? classes.empty : classes.whole}>{whole}</Text>
			<Text className={classes.cents}>.{fraction}</Text>
		</View>
	);
}

/** «S/ 12.50» in a row. */
export function money(cents: number): string {
	return `S/ ${formatCents(cents)}`;
}

/** A list row: name and detail on the left, value on the right. */
export function Row({
	name,
	detail,
	value,
	onPress,
}: {
	name: string;
	detail?: ReactNode;
	value: ReactNode;
	onPress?: () => void;
}) {
	return (
		<Pressable
			className="min-h-[58px] flex-row items-center justify-between gap-3 py-2 active:bg-press"
			disabled={!onPress}
			onPress={onPress}
		>
			<View className="min-w-0 flex-1 gap-[3px]">
				<Text className="font-sans text-[15px] text-foreground" numberOfLines={1}>
					{name}
				</Text>
				{detail ? <View className="flex-row items-center gap-1.5">{detail}</View> : null}
			</View>
			<View className="flex-row items-center gap-1">{value}</View>
		</Pressable>
	);
}

/** The muted line under a row's name. */
export function RowDetail({ children }: { children: ReactNode }) {
	return <Text className="font-sans text-[13px] text-muted-foreground">{children}</Text>;
}

const VALUE_TONES = {
	plain: "font-sans text-[15px] text-foreground tabular-nums",
	income: "font-sans text-[15px] text-success tabular-nums",
	empty: "font-sans text-[15px] text-muted-foreground tabular-nums",
};

/** The value at the right of a row: income in green, an empty amount in grey. */
export function RowValue({
	children,
	tone = "plain",
}: {
	children: ReactNode;
	tone?: keyof typeof VALUE_TONES;
}) {
	return <Text className={VALUE_TONES[tone]}>{children}</Text>;
}

export function Chevron() {
	return (
		<Image
			source={require("@/assets/mira/next.png")}
			className="size-[18px]"
			tintColorClassName="accent-muted-foreground"
		/>
	);
}

const BUTTONS = {
	primary: {
		box: "h-[54px] items-center justify-center rounded-full bg-primary disabled:opacity-60",
		text: "font-sans text-base text-primary-foreground",
	},
	warning: {
		box: "h-[54px] items-center justify-center rounded-full bg-warning-foreground disabled:opacity-60",
		text: "font-sans text-base text-primary-foreground",
	},
	text: {
		box: "h-12 items-center justify-center disabled:opacity-60",
		text: "font-sans text-[15px] text-foreground",
	},
	"text-warning": {
		box: "h-12 items-center justify-center disabled:opacity-60",
		text: "font-sans text-[15px] text-warning-foreground",
	},
};

/** The design's btn, btn.amb, tbtn and tbtn.amb. */
export function Button({
	label,
	variant,
	onPress,
	disabled,
}: {
	label: string;
	variant: keyof typeof BUTTONS;
	onPress: () => void;
	disabled?: boolean;
}) {
	const classes = BUTTONS[variant];
	return (
		<Pressable className={classes.box} disabled={disabled} onPress={onPress}>
			<Text className={classes.text}>{label}</Text>
		</Pressable>
	);
}

/** An error in line, in amber. */
export function ErrorText({ children }: { children: ReactNode }) {
	return <Text className="font-sans text-sm text-warning-foreground">{children}</Text>;
}

/** A screen that could not load: says what failed and offers to ask again, as on the web. */
export function LoadError({ message, retry }: { message: string; retry: () => void }) {
	return (
		<View className="flex-1 gap-3 bg-background px-6 pt-safe-offset-6">
			<ErrorText>{message}</ErrorText>
			<Button label="Reintentar" variant="text" onPress={retry} />
		</View>
	);
}
