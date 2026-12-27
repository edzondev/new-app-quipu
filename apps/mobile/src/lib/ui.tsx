// Pieces of the design (docs/diseno-v2) that more than one feature uses.
import { BottomSheet, RNHostView } from "@expo/ui";
import { imePadding } from "@expo/ui/jetpack-compose/modifiers";
import { formatCents } from "@quipu/backend/shared/format";
import * as Haptics from "expo-haptics";
import { Children, type ReactNode, useState } from "react";
import {
	ActivityIndicator,
	Platform,
	Pressable,
	Text,
	TextInput,
	type TextInputProps,
	View,
} from "react-native";
import { KeyboardAvoidingView as KeyboardControllerAvoidingView } from "react-native-keyboard-controller";
import Animated, {
	cubicBezier,
	Easing,
	FadeInDown,
	FadeOut,
	LayoutAnimationConfig,
	ZoomIn,
} from "react-native-reanimated";
import { useResolveClassNames, withUniwind } from "uniwind";
import { ENVELOPE_DOT, ENVELOPE_LABELS, ENVELOPES, type Envelope } from "./budget";
import { Icon, type IconName } from "./icons";
import { hideToast, undoToast, useToast } from "./toast";

// Android is edge-to-edge, so the system does not resize the window for the keyboard: this does it.
// Needs the KeyboardProvider of the root layout.
export const KeyboardAvoidingView = withUniwind(KeyboardControllerAvoidingView);

// ---------- motion ----------

/** The design's curves: ease-out for what enters or answers a touch, ease-in-out for what moves. */
export const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
const EASE_IN_OUT = cubicBezier(0.77, 0, 0.175, 1);
export const easeOut = Easing.bezier(0.23, 1, 0.32, 1);

/** A new amount or row rises 10 px in 280 ms. */
const rise = FadeInDown.duration(280)
	.easing(easeOut)
	.withInitialValues({ transform: [{ translateY: 10 }] });

/**
 * Something to touch: `className` places it, `box` draws it and `pressedBox` while it is pressed.
 * It shrinks a little while pressed, in 140 ms ease-out.
 */
export function Tap({
	onPress,
	className,
	box,
	pressedBox,
	scale = 0.97,
	label,
	role = "button",
	selected,
	children,
}: {
	onPress?: () => void;
	className?: string;
	box: string;
	pressedBox?: string;
	scale?: number;
	label?: string;
	role?: "button" | "radio" | "checkbox" | "switch";
	selected?: boolean;
	children: ReactNode;
}) {
	return (
		<Pressable
			className={className}
			onPress={onPress}
			disabled={!onPress}
			accessibilityRole={role}
			accessibilityLabel={label}
			accessibilityState={role === "button" ? undefined : { checked: selected }}
		>
			{({ pressed }) => (
				<Animated.View
					className={pressed && pressedBox ? pressedBox : box}
					style={{
						transform: [{ scale: pressed ? scale : 1 }],
						transitionProperty: "transform",
						transitionDuration: 140,
						transitionTimingFunction: EASE_OUT,
					}}
				>
					{children}
				</Animated.View>
			)}
		</Pressable>
	);
}

// ---------- text ----------

/** q-h1: a screen's title. With a line under 39 px Android cuts the bottom of the «j». */
export function Title({ children, center }: { children: ReactNode; center?: boolean }) {
	return (
		<Text
			className={
				center
					? "mb-[3px] text-center font-display text-[32px] leading-10 tracking-[-0.6px] text-foreground"
					: "mb-[3px] font-display text-[32px] leading-10 tracking-[-0.6px] text-foreground"
			}
		>
			{children}
		</Text>
	);
}

/** q-h2: a sheet's title. */
export function Heading({ children, center }: { children: ReactNode; center?: boolean }) {
	return (
		<Text
			className={
				center
					? "mb-1.5 text-center font-display text-2xl leading-[29px] tracking-[-0.4px] text-foreground"
					: "mb-1.5 font-display text-2xl leading-[29px] tracking-[-0.4px] text-foreground"
			}
		>
			{children}
		</Text>
	);
}

/** q-lead: the line under a title. */
export function Lead({ children, center }: { children: ReactNode; center?: boolean }) {
	return (
		<Text
			className={
				center
					? "text-center font-sans text-[15px] leading-[22px] text-muted-foreground"
					: "font-sans text-[15px] leading-[22px] text-muted-foreground"
			}
		>
			{children}
		</Text>
	);
}

/** q-eb: the small uppercase label, as in «Puedes gastar hoy». */
export function Eyebrow({ children, center }: { children: ReactNode; center?: boolean }) {
	return (
		<Text
			className={
				center
					? "text-center font-sans-semibold text-[11px] tracking-[1.3px] text-muted-foreground uppercase"
					: "font-sans-semibold text-[11px] tracking-[1.3px] text-muted-foreground uppercase"
			}
		>
			{children}
		</Text>
	);
}

/** q-help: a note under a field or a list. `warn` is the amber inline error. */
export function Help({ children, warn }: { children: ReactNode; warn?: boolean }) {
	return (
		<Text
			className={
				warn
					? "px-1 font-sans text-[13px] leading-[19px] text-warning-foreground"
					: "px-1 font-sans text-[13px] leading-[19px] text-muted-foreground"
			}
		>
			{children}
		</Text>
	);
}

/** q-quote: what was said, between «». */
export function Quote({ children, center }: { children: string; center?: boolean }) {
	return (
		<Text
			className={
				center
					? "mb-2.5 text-center font-display text-[19px] leading-[26px] text-foreground-soft"
					: "mb-2.5 font-display text-[19px] leading-[26px] text-foreground-soft"
			}
		>
			«{children}»
		</Text>
	);
}

/** q-sec: a list's eyebrow, with something at its right («Ver todo», a total). */
export function Section({ title, children }: { title: string; children?: ReactNode }) {
	return (
		<View className="mt-[30px] mb-1 min-h-6 flex-row items-center justify-between">
			<Eyebrow>{title}</Eyebrow>
			{children}
		</View>
	);
}

/** Bold words inside a paragraph. */
export function Strong({ children }: { children: ReactNode }) {
	return <Text className="font-sans-semibold text-foreground">{children}</Text>;
}

/** «S/ 12.50» in a row. */
export function money(cents: number): string {
	return `S/\u00a0${formatCents(cents)}`;
}

// Whole class names per size (Uniwind only sees whole strings). Sizes from q-amt: the currency at
// .34em and the céntimos at .46em, both muted; −.035em letter spacing.
const AMOUNT = {
	xl: {
		currency: "mt-3.5 mr-3.5 font-sans text-[22px] leading-none text-muted-foreground",
		whole: "font-sans text-[64px] leading-none tracking-[-2.2px] text-foreground tabular-nums",
		cents: "mt-2 font-sans text-[29px] leading-none text-muted-foreground tabular-nums",
	},
	xlWarn: {
		currency: "mt-3.5 mr-3.5 font-sans text-[22px] leading-none text-warning-foreground",
		whole:
			"font-sans text-[64px] leading-none tracking-[-2.2px] text-warning-foreground tabular-nums",
		cents: "mt-2 font-sans text-[29px] leading-none text-warning-foreground tabular-nums",
	},
	l: {
		currency: "mt-2.5 mr-2.5 font-sans text-base leading-none text-muted-foreground",
		whole: "font-sans text-5xl leading-none tracking-[-1.7px] text-foreground tabular-nums",
		cents: "mt-1.5 font-sans text-[22px] leading-none text-muted-foreground tabular-nums",
	},
	m: {
		currency: "mt-2 mr-2 font-sans text-xs leading-none text-muted-foreground",
		whole: "font-sans text-[34px] leading-none tracking-[-1.2px] text-foreground tabular-nums",
		cents: "mt-1 font-sans text-base leading-none text-muted-foreground tabular-nums",
	},
};

/**
 * q-amt: «S/ 47.59» with a small currency and small céntimos, «−S/ 80.00» below zero. When the
 * amount changes, the new one rises in.
 */
export function Amount({ cents, size }: { cents: number; size: keyof typeof AMOUNT }) {
	const [whole, fraction] = formatCents(Math.abs(cents)).split(".");
	const classes = AMOUNT[size];
	return (
		<LayoutAnimationConfig skipEntering>
			<Animated.View key={cents} entering={rise} className="flex-row items-start">
				<Text className={classes.currency}>{cents < 0 ? "−S/" : "S/"}</Text>
				<Text className={classes.whole}>{whole}</Text>
				<Text className={classes.cents}>.{fraction}</Text>
			</Animated.View>
		</LayoutAnimationConfig>
	);
}

// ---------- buttons ----------

const BUTTON = {
	primary: {
		box: "h-[54px] flex-row items-center justify-center gap-2.5 rounded-full bg-primary",
		text: "font-sans-semibold text-base text-primary-foreground",
	},
	warning: {
		box: "h-[54px] flex-row items-center justify-center gap-2.5 rounded-full bg-warning-foreground",
		text: "font-sans-semibold text-base text-primary-foreground",
	},
	"ghost-small": {
		box: "h-11 flex-row items-center justify-center gap-2.5 rounded-full border border-outline",
		text: "font-sans-semibold text-[15px] text-foreground",
	},
	small: {
		box: "h-11 flex-row items-center justify-center gap-2.5 rounded-full bg-primary",
		text: "font-sans-semibold text-[15px] text-primary-foreground",
	},
};

/** q-btn, its amb and small forms and the small ghost. `waiting` is q-btn.wait: still there, but faded. */
export function Button({
	label,
	variant = "primary",
	icon,
	onPress,
	waiting,
}: {
	label: string;
	variant?: keyof typeof BUTTON;
	icon?: IconName;
	onPress: () => void;
	waiting?: boolean;
}) {
	const classes = BUTTON[variant];
	return (
		<Tap
			className={waiting ? "opacity-50" : undefined}
			box={classes.box}
			label={label}
			onPress={waiting ? undefined : onPress}
		>
			{icon ? (
				<Icon
					name={icon}
					size={variant === "primary" ? 22 : 20}
					colorClassName={
						variant === "primary" || variant === "small"
							? "accent-primary-foreground"
							: "accent-foreground"
					}
				/>
			) : null}
			<Text className={classes.text}>{label}</Text>
		</Tap>
	);
}

const TEXT_BUTTON = {
	plain: "font-sans-semibold text-[15px] text-foreground",
	warning: "font-sans-semibold text-[15px] text-warning-foreground",
	muted: "font-sans-semibold text-[15px] text-muted-foreground",
	soft: "font-sans-semibold text-[15px] text-foreground-soft",
};

/** q-tbtn: a button without a fill. `start` sits at the left, as «Reenviar código». */
export function TextButton({
	label,
	tone = "plain",
	start,
	icon,
	onPress,
}: {
	label: string;
	tone?: keyof typeof TEXT_BUTTON;
	start?: boolean;
	/** After the label, as the arrow of a link that leaves the app. */
	icon?: IconName;
	onPress?: () => void;
}) {
	return (
		<Tap
			className={start ? "-ml-3 self-start" : undefined}
			box={
				start
					? "h-12 justify-center rounded-full px-3"
					: "h-12 items-center justify-center rounded-full"
			}
			pressedBox={
				start
					? "h-12 justify-center rounded-full bg-muted px-3"
					: "h-12 items-center justify-center rounded-full bg-muted"
			}
			label={label}
			onPress={onPress}
		>
			<View className="flex-row items-center gap-1">
				<Text className={TEXT_BUTTON[tone]}>{label}</Text>
				{icon ? <Icon name={icon} size={18} colorClassName="accent-foreground" /> : null}
			</View>
		</Tap>
	);
}

/**
 * q-top: the 56 px bar of a pushed screen, with its back button (an X on a modal). `children` go at
 * the right.
 */
export function TopBar({
	onBack,
	close,
	children,
}: {
	onBack: () => void;
	close?: boolean;
	children?: ReactNode;
}) {
	return (
		<View className="h-14 flex-row items-center justify-between px-2 pt-1.5">
			<Tap
				box="size-11 items-center justify-center rounded-full"
				pressedBox="size-11 items-center justify-center rounded-full bg-muted"
				scale={0.92}
				label={close ? "Cerrar" : "Atrás"}
				onPress={onBack}
			>
				<Icon name={close ? "close" : "back"} colorClassName="accent-foreground" />
			</Tap>
			{children}
		</View>
	);
}

// ---------- rows ----------

/** q-row-n: a row's name, cut with an ellipsis. */
export function RowName({ children }: { children: ReactNode }) {
	return (
		<Text className="shrink font-sans text-[15px] text-foreground" numberOfLines={1}>
			{children}
		</Text>
	);
}

/** q-row-s: the muted line under a row's name. */
export function RowSub({ children }: { children: ReactNode }) {
	return (
		<Text className="font-sans text-[13px] text-muted-foreground" numberOfLines={1}>
			{children}
		</Text>
	);
}

const ROW_VALUE = {
	plain: "font-sans text-[15px] text-foreground tabular-nums",
	income: "font-sans text-[15px] text-success tabular-nums",
	muted: "font-sans text-[15px] text-muted-foreground tabular-nums",
};

/** q-row-v: the value at a row's right. Income in green. */
export function RowValue({
	children,
	tone = "plain",
}: {
	children: ReactNode;
	tone?: keyof typeof ROW_VALUE;
}) {
	return <Text className={ROW_VALUE[tone]}>{children}</Text>;
}

/** q-row tap: a row that reaches past its padding and darkens while pressed. */
export function TapRow({
	onPress,
	label,
	children,
}: {
	onPress: () => void;
	label?: string;
	children: ReactNode;
}) {
	return (
		<Tap
			className="-mx-3"
			box="min-h-[60px] flex-row items-center justify-between gap-3 rounded-2xl px-3 py-2.5"
			pressedBox="min-h-[60px] flex-row items-center justify-between gap-3 rounded-2xl bg-muted px-3 py-2.5"
			scale={1}
			label={label}
			onPress={onPress}
		>
			{children}
		</Tap>
	);
}

/** q-grp: a white card of rows with lines between them. */
export function Group({ children }: { children: ReactNode }) {
	return (
		<View className="mt-2.5 overflow-hidden rounded-[20px] border border-hairline bg-popover px-4 py-0.5">
			{Children.toArray(children).map((child, index) => (
				<View key={index}>
					{index > 0 ? <View className="-mx-4 h-px bg-border" /> : null}
					{child}
				</View>
			))}
		</View>
	);
}

/** A row of q-grp: an icon, a name and what goes at the right. Amber ones close the session. */
export function GroupRow({
	icon,
	name,
	warning,
	role,
	selected,
	onPress,
	children,
}: {
	icon?: IconName;
	name: string;
	warning?: boolean;
	role?: "switch" | "checkbox";
	selected?: boolean;
	onPress?: () => void;
	children?: ReactNode;
}) {
	return (
		<Tap
			className="-mx-4"
			box="min-h-[54px] flex-row items-center justify-between gap-3 px-4 py-1.5"
			pressedBox="min-h-[54px] flex-row items-center justify-between gap-3 bg-muted px-4 py-1.5"
			scale={1}
			role={role}
			selected={selected}
			label={name}
			onPress={onPress}
		>
			<View className="min-w-0 flex-1 flex-row items-center gap-3">
				{icon ? (
					<Icon
						name={icon}
						size={20}
						colorClassName={warning ? "accent-warning-foreground" : "accent-foreground-soft"}
					/>
				) : null}
				<Text
					className={
						warning
							? "min-w-0 flex-1 font-sans text-[15px] text-warning-foreground"
							: "min-w-0 flex-1 font-sans text-[15px] text-foreground"
					}
					numberOfLines={1}
				>
					{name}
				</Text>
			</View>
			{children}
		</Tap>
	);
}

/** The chevron at the right of a row that opens something. */
export function Chevron() {
	return <Icon name="chevron" size={18} colorClassName="accent-muted-foreground" />;
}

// ---------- small parts ----------

export function Dot({ envelope }: { envelope: Envelope }) {
	return <View className={ENVELOPE_DOT[envelope]} />;
}

/** q-offline: the amber «Sin conexión» pill. */
export function OfflinePill() {
	return (
		<View className="h-[30px] flex-row items-center gap-1.5 rounded-full bg-warning-soft px-3">
			<Icon name="wifiOff" size={15} colorClassName="accent-warning-foreground" />
			<Text className="font-sans-semibold text-[12.5px] text-warning-foreground">Sin conexión</Text>
		</View>
	);
}

const PILL = {
	warn: {
		box: "flex-row items-center gap-[5px] rounded-full bg-warning-soft px-[9px] py-[3px]",
		text: "font-sans-semibold text-xs text-warning-foreground",
		icon: "accent-warning-foreground",
	},
	info: {
		box: "flex-row items-center gap-[5px] rounded-full bg-muted px-[9px] py-[3px]",
		text: "font-sans-semibold text-xs text-foreground-soft",
		icon: "accent-foreground-soft",
	},
	ok: {
		box: "flex-row items-center gap-[5px] rounded-full bg-success-soft px-[9px] py-[3px]",
		text: "font-sans-semibold text-xs text-success",
		icon: "accent-success",
	},
	new: {
		box: "flex-row items-center gap-[5px] rounded-full bg-primary-soft px-[9px] py-[3px]",
		text: "font-sans-semibold text-xs text-primary-strong",
		icon: "accent-primary-strong",
	},
};

/** q-pill: a short state, as «Activo» or «Ahorra 42%», with an icon before it if any. */
export function Pill({
	children,
	tone = "ok",
	icon,
}: {
	children: ReactNode;
	tone?: keyof typeof PILL;
	icon?: IconName;
}) {
	return (
		<View className={PILL[tone].box}>
			{icon ? <Icon name={icon} size={14} colorClassName={PILL[tone].icon} /> : null}
			<Text className={PILL[tone].text}>{children}</Text>
		</View>
	);
}

/** q-av: the initial in a warm circle. */
export function Avatar({ name, large }: { name: string; large?: boolean }) {
	return (
		<View
			className={
				large
					? "size-14 items-center justify-center rounded-full bg-warm"
					: "size-9 items-center justify-center rounded-full bg-warm"
			}
		>
			<Text
				className={
					large
						? "font-display text-2xl text-primary-strong"
						: "font-display text-base text-primary-strong"
				}
			>
				{name.trim().charAt(0).toUpperCase() || "E"}
			</Text>
		</View>
	);
}

const CHIP = {
	plain: {
		box: "h-10 flex-row items-center gap-2 rounded-full border border-hairline bg-popover px-4",
		text: "font-sans-semibold text-sm text-foreground",
	},
	soft: {
		box: "h-10 flex-row items-center gap-2 rounded-full border border-muted bg-muted px-4",
		text: "font-sans-semibold text-sm text-foreground",
	},
	"small-selected": {
		box: "h-[34px] flex-row items-center gap-2 rounded-full border border-foreground bg-foreground px-3",
		text: "font-sans-semibold text-[13px] text-background",
	},
	"small-soft": {
		box: "h-[34px] flex-row items-center gap-2 rounded-full border border-muted bg-muted px-3",
		text: "font-sans-semibold text-[13px] text-foreground",
	},
};

/** q-chip: plain, selected (on), soft, and their small forms. */
export function Chip({
	label,
	look = "plain",
	envelope,
	onPress,
}: {
	label: string;
	look?: keyof typeof CHIP;
	envelope?: Envelope;
	onPress?: () => void;
}) {
	return (
		<Tap box={CHIP[look].box} scale={0.96} label={label} onPress={onPress}>
			{envelope ? <Dot envelope={envelope} /> : null}
			<Text className={CHIP[look].text}>{label}</Text>
		</Tap>
	);
}

const BAR_FILL: Record<Envelope, string> = {
	needs: "h-full rounded-full bg-envelope-needs",
	wants: "h-full rounded-full bg-envelope-wants",
	savings: "h-full rounded-full bg-envelope-savings",
};

/** q-bar: how full an envelope or a goal is. The fill moves in 500 ms when it changes. */
export function Bar({
	envelope,
	fraction,
	big,
}: {
	envelope: Envelope;
	fraction: number;
	big?: boolean;
}) {
	return (
		<View
			className={
				big
					? "h-2 overflow-hidden rounded-full bg-muted"
					: "h-1 overflow-hidden rounded-full bg-muted"
			}
		>
			<Animated.View
				className={BAR_FILL[envelope]}
				style={{
					transformOrigin: "left",
					transform: [{ scaleX: Math.max(0, Math.min(1, fraction)) }],
					transitionProperty: "transform",
					transitionDuration: 500,
					transitionTimingFunction: EASE_OUT,
				}}
			/>
		</View>
	);
}

const GROW_X = {
	from: { transform: [{ scaleX: 0 }] },
	to: { transform: [{ scaleX: 1 }] },
};

const SPLIT_PART: Record<Envelope, string> = {
	needs: "h-full rounded-[7px] bg-envelope-needs",
	wants: "h-full rounded-[7px] bg-envelope-wants",
	savings: "h-full rounded-[7px] bg-envelope-savings",
};

/** q-split: the 50·30·20 bar. It grows in, one part after the other, unless `still`. */
export function Split({ parts, still }: { parts: Record<Envelope, number>; still?: boolean }) {
	return (
		<View className="h-3.5 flex-row gap-[3px]">
			{ENVELOPES.map((envelope, index) =>
				still ? (
					<View key={envelope} className={SPLIT_PART[envelope]} style={{ flex: parts[envelope] }} />
				) : (
					<Animated.View
						key={envelope}
						className={SPLIT_PART[envelope]}
						style={{
							flex: parts[envelope],
							transformOrigin: "left",
							animationName: GROW_X,
							animationDuration: 700,
							animationDelay: index * 110,
							animationTimingFunction: EASE_OUT,
							animationFillMode: "backwards",
						}}
					/>
				),
			)}
		</View>
	);
}

/** q-empty: the grey box of an empty list. */
export function Empty({ children }: { children: ReactNode }) {
	return (
		<View className="mt-2.5 rounded-[20px] bg-muted p-[18px]">
			<Text className="font-sans text-sm leading-[21px] text-foreground-soft">{children}</Text>
		</View>
	);
}

/** While a screen's data arrives: the clay spinner, where the data will show. */
export function Loading() {
	return (
		<ActivityIndicator
			className="py-12"
			size="large"
			colorClassName="accent-primary"
			accessibilityLabel="Cargando"
		/>
	);
}

/** A screen that could not load: what failed, and a way to ask again. */
export function LoadError({ message, retry }: { message: string; retry: () => void }) {
	return (
		<View className="flex-1 bg-background px-6 pt-safe-offset-6">
			<Help warn>{message}</Help>
			<TextButton label="Reintentar" onPress={retry} />
		</View>
	);
}

// ---------- controls ----------

/** q-seg: two or three options; the white thumb slides to the chosen one in 240 ms. */
export function Segmented<Value extends string>({
	options,
	value,
	onChange,
	label,
}: {
	options: { value: Value; label: string; envelope?: Envelope }[];
	value: Value;
	onChange: (value: Value) => void;
	label: string;
}) {
	const index = Math.max(
		0,
		options.findIndex((option) => option.value === value),
	);
	const width = 100 / options.length;
	return (
		<View
			className="flex-row rounded-full bg-muted p-1"
			accessibilityRole="radiogroup"
			accessibilityLabel={label}
		>
			<View className="absolute inset-1">
				<Animated.View
					className="absolute inset-y-0 px-0.5"
					style={{
						width: `${width}%`,
						left: `${index * width}%`,
						transitionProperty: "left",
						transitionDuration: 240,
						transitionTimingFunction: EASE_IN_OUT,
					}}
				>
					<View className="flex-1 rounded-full border border-hairline bg-popover lift-thumb" />
				</Animated.View>
			</View>
			{options.map((option) => (
				// The same share as the thumb. With flex-1, Android widened the option with the longest
				// label, and «Necesidades» slid out from under the thumb.
				<View key={option.value} style={{ width: `${width}%` }}>
					<Tap
						box="h-11 flex-row items-center justify-center gap-[7px] rounded-full px-1"
						scale={0.96}
						role="radio"
						selected={option.value === value}
						label={option.label}
						onPress={() => {
							if (option.value === value) return;
							void Haptics.selectionAsync();
							onChange(option.value);
						}}
					>
						{option.envelope ? <Dot envelope={option.envelope} /> : null}
						{/* On a narrow phone or with a large font, «Necesidades» shrinks instead of spilling. */}
						<Text
							className={
								option.value === value
									? "shrink font-sans-semibold text-[13.5px] text-foreground"
									: "shrink font-sans-semibold text-[13.5px] text-foreground-soft"
							}
							numberOfLines={1}
							adjustsFontSizeToFit
							minimumFontScale={0.75}
						>
							{option.label}
						</Text>
					</Tap>
				</View>
			))}
		</View>
	);
}

const ENVELOPE_OPTIONS = ENVELOPES.map((envelope) => ({
	value: envelope,
	label: ENVELOPE_LABELS[envelope],
	envelope,
}));

/** The Necesidades · Gustos · Ahorro choice of a spend. */
export function EnvelopePicker({
	value,
	onChange,
}: {
	value: Envelope;
	onChange: (envelope: Envelope) => void;
}) {
	return <Segmented options={ENVELOPE_OPTIONS} value={value} onChange={onChange} label="Sobre" />;
}

/** q-tg: the switch at the right of a row. */
export function Toggle({ on }: { on: boolean }) {
	return (
		<View
			className={
				on
					? "h-[30px] w-[50px] rounded-full border-[1.5px] border-primary bg-primary"
					: "h-[30px] w-[50px] rounded-full border-[1.5px] border-outline bg-toggle-off"
			}
		>
			<Animated.View
				className={
					on
						? "absolute top-[2.5px] left-[2.5px] size-[22px] rounded-full bg-primary-foreground"
						: "absolute top-[2.5px] left-[2.5px] size-[22px] rounded-full bg-outline"
				}
				style={{
					transform: [{ translateX: on ? 20 : 0 }],
					transitionProperty: "transform",
					transitionDuration: 220,
					transitionTimingFunction: EASE_OUT,
				}}
			/>
		</View>
	);
}

/** q-ck-b: the box of a checkbox. The check pops in after the fill. */
export function CheckBox({ on }: { on: boolean }) {
	return (
		<View
			className={
				on
					? "size-6 items-center justify-center rounded-[7px] border-2 border-primary bg-primary"
					: "size-6 items-center justify-center rounded-[7px] border-2 border-outline"
			}
		>
			{on ? (
				<Animated.View entering={ZoomIn.duration(200).delay(120).easing(easeOut)}>
					<Icon name="check" size={16} colorClassName="accent-primary-foreground" />
				</Animated.View>
			) : null}
		</View>
	);
}

/** q-rad: a round choice. */
export function Radio({ on }: { on: boolean }) {
	return (
		<View
			className={
				on
					? "size-[22px] rounded-full border-[7px] border-primary"
					: "size-[22px] rounded-full border-2 border-outline"
			}
		/>
	);
}

/** q-field: a label over a grey input that outlines itself while typing. */
export function Field({ label, ...input }: { label: string } & TextInputProps) {
	return (
		<View className="mt-4 gap-[7px]">
			<Text className="pl-1 font-sans-semibold text-[13px] text-foreground-soft">{label}</Text>
			<TextInput
				className="h-[54px] rounded-[18px] border-[1.5px] border-muted bg-muted px-[18px] font-sans text-base text-foreground focus:border-foreground"
				placeholderTextColorClassName="accent-muted-foreground"
				cursorColorClassName="accent-primary"
				accessibilityLabel={label}
				{...input}
			/>
		</View>
	);
}

/** q-amt-in: the big amount of a spend being fixed. It turns peach while typing. */
export function AmountInput({
	value,
	onChangeText,
}: {
	value: string;
	onChangeText: (text: string) => void;
}) {
	return (
		<View className="flex-row items-start gap-1.5">
			<Text className="mt-3.5 font-sans text-lg text-muted-foreground">S/</Text>
			<TextInput
				className="flex-1 rounded-[14px] py-1 font-sans text-[52px] tracking-[-1.8px] text-foreground tabular-nums focus:bg-primary-soft focus:px-2.5"
				cursorColorClassName="accent-primary"
				keyboardType="decimal-pad"
				accessibilityLabel="Monto"
				value={value}
				onChangeText={onChangeText}
			/>
		</View>
	);
}

/** q-concept: what the spend was, editable under the amount. */
export function ConceptInput({
	value,
	onChangeText,
	placeholder,
}: {
	value: string;
	onChangeText: (text: string) => void;
	placeholder: string;
}) {
	return (
		<TextInput
			className="mt-1.5 mb-[18px] p-0 font-sans text-base text-foreground-soft"
			cursorColorClassName="accent-primary"
			placeholderTextColorClassName="accent-muted-foreground"
			accessibilityLabel="Concepto"
			placeholder={placeholder}
			maxLength={40}
			value={value}
			onChangeText={onChangeText}
		/>
	);
}

// ---------- sheet ----------

// Width from the sheet, height from the content.
const MATCH_HEIGHT = { vertical: true };
// The keyboard pushes the sheet up on Android; iOS does it on its own.
const KEYBOARD_MODIFIERS = Platform.OS === "android" ? [imePadding()] : undefined;

/** q-sheet: a bottom sheet. `tall` is the 470 px one of voice and editing. */
export function Sheet({
	isPresented,
	onDismiss,
	tall,
	children,
}: {
	isPresented: boolean;
	onDismiss: () => void;
	tall?: boolean;
	children: ReactNode;
}) {
	const { backgroundColor } = useResolveClassNames("bg-popover");
	return (
		<BottomSheet
			isPresented={isPresented}
			onDismiss={onDismiss}
			containerColor={backgroundColor}
			contentPadding={0}
			modifiers={KEYBOARD_MODIFIERS}
		>
			<RNHostView matchContents={MATCH_HEIGHT}>
				{/* Closing, it is still on screen for a moment: a second tap would save twice. */}
				<View
					pointerEvents={isPresented ? "auto" : "none"}
					className={
						tall ? "min-h-[470px] bg-popover px-6 pt-1 pb-8.5" : "bg-popover px-6 pt-1 pb-8.5"
					}
				>
					{children}
				</View>
			</RNHostView>
		</BottomSheet>
	);
}

/** q-acts: the buttons at the bottom of a sheet. */
export function SheetActions({ children }: { children: ReactNode }) {
	return <View className="mt-auto gap-1 pt-5">{children}</View>;
}

/**
 * Which sheet is up. It keeps the last content after closing, so the sheet leaves with it in place;
 * a new `show` starts the sheet fresh.
 */
export function useSheet<Content>() {
	const [state, setState] = useState<{ open: boolean; content: Content | null; key: number }>({
		open: false,
		content: null,
		key: 0,
	});
	return {
		...state,
		show: (content: Content) => setState((s) => ({ open: true, content, key: s.key + 1 })),
		/**
		 * Changes what this sheet shows, as one step leads to the next. An answer that comes late does
		 * not change another sheet opened in the meantime.
		 */
		swap: (content: Content) => setState((s) => (s.key === state.key ? { ...s, content } : s)),
		close: () => setState((s) => ({ ...s, open: false })),
	};
}

// ---------- toast ----------

const TOAST = {
	dock: "absolute inset-x-4 bottom-[92px] min-h-[54px] flex-row items-center gap-3 rounded-[18px] bg-foreground py-1.5 pr-1.5 pl-[18px] lift-toast",
	tabs: "absolute inset-x-4 bottom-4 min-h-[54px] flex-row items-center gap-3 rounded-[18px] bg-foreground py-1.5 pr-1.5 pl-[18px] lift-toast",
	screen:
		"absolute inset-x-4 bottom-safe-or-10 min-h-[54px] flex-row items-center gap-3 rounded-[18px] bg-foreground py-1.5 pr-1.5 pl-[18px] lift-toast",
};

const toastIn = FadeInDown.duration(400)
	.easing(easeOut)
	.withInitialValues({ transform: [{ translateY: 16 }] });

/**
 * q-toast: the dark notice with «Deshacer». It sits over the dock on Inicio, Movimientos and
 * Ahorros, over the tabs on Ajustes and at the bottom elsewhere.
 */
export function Toast({ place }: { place: keyof typeof TOAST }) {
	const toast = useToast();
	if (!toast) return null;
	return (
		<Animated.View
			key={toast.id}
			entering={toastIn}
			exiting={FadeOut.duration(200)}
			className={TOAST[place]}
			accessibilityLiveRegion="polite"
		>
			<Text
				className={
					toast.warn
						? "flex-1 font-sans text-[14.5px] text-warning-soft"
						: "flex-1 font-sans text-[14.5px] text-background"
				}
			>
				{toast.text}
			</Text>
			{toast.undo ? (
				<Tap
					box="h-[42px] justify-center rounded-xl px-3.5"
					scale={0.95}
					label="Deshacer"
					onPress={() => void undoToast()}
				>
					<Text className="font-sans-bold text-[14.5px] text-primary-soft">Deshacer</Text>
				</Tap>
			) : null}
			{/* Closes it without undoing; otherwise it follows you across tabs until it times out. */}
			<Pressable
				className="absolute -top-2.5 -right-1.5 size-7 items-center justify-center rounded-full border border-hairline bg-popover lift-thumb"
				hitSlop={8}
				accessibilityRole="button"
				accessibilityLabel="Cerrar aviso"
				onPress={hideToast}
			>
				<Icon name="close" size={14} colorClassName="accent-foreground" />
			</Pressable>
		</Animated.View>
	);
}
