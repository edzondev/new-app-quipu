// The design's icons, taken from reicon. Color with colorClassName="accent-…".
import Svg, { Path } from "react-native-svg";
import type { IconComponent } from "reicon-react-native/createIcon";
import { ArrowUpRight } from "reicon-react-native/icons/ArrowUpRight";
import { Bank } from "reicon-react-native/icons/Bank";
import { Bell } from "reicon-react-native/icons/Bell";
import { Chat } from "reicon-react-native/icons/Chat";
import { Check } from "reicon-react-native/icons/Check";
import { ChevronExpandY } from "reicon-react-native/icons/ChevronExpandY";
import { ChevronLeft } from "reicon-react-native/icons/ChevronLeft";
import { ChevronRight } from "reicon-react-native/icons/ChevronRight";
import { Clock } from "reicon-react-native/icons/Clock";
import { Envelope } from "reicon-react-native/icons/Envelope";
import { Export } from "reicon-react-native/icons/Export";
import { Fingerprint } from "reicon-react-native/icons/Fingerprint";
import { Gear } from "reicon-react-native/icons/Gear";
import { Home } from "reicon-react-native/icons/Home";
import { Keyboard } from "reicon-react-native/icons/Keyboard";
import { List3 } from "reicon-react-native/icons/List3";
import { Lock } from "reicon-react-native/icons/Lock";
import { Logout } from "reicon-react-native/icons/Logout";
import { Microphone } from "reicon-react-native/icons/Microphone";
import { MoneyBag } from "reicon-react-native/icons/MoneyBag";
import { Moon } from "reicon-react-native/icons/Moon";
import { Plus } from "reicon-react-native/icons/Plus";
import { Refresh } from "reicon-react-native/icons/Refresh";
import { Sparkle } from "reicon-react-native/icons/Sparkle";
import { Tag } from "reicon-react-native/icons/Tag";
import { Trash2 } from "reicon-react-native/icons/Trash2";
import { WifiOff } from "reicon-react-native/icons/WifiOff";
import { X } from "reicon-react-native/icons/X";
import { useCSSVariable, withUniwind } from "uniwind";

// reicon has no jar or piggy bank (Ahorros): MoneyBag.
const ICONS = {
	mic: Microphone,
	keyboard: Keyboard,
	chevron: ChevronRight,
	back: ChevronLeft,
	close: X,
	home: Home,
	list: List3,
	jar: MoneyBag,
	gear: Gear,
	trash: Trash2,
	wifiOff: WifiOff,
	check: Check,
	plus: Plus,
	cycle: Refresh,
	logout: Logout,
	envelope: Envelope,
	moon: Moon,
	upDown: ChevronExpandY,
	spark: Sparkle,
	clock: Clock,
	bell: Bell,
	export: Export,
	external: ArrowUpRight,
	chat: Chat,
	tag: Tag,
	bank: Bank,
	lock: Lock,
	finger: Fingerprint,
} satisfies Record<string, IconComponent>;

export type IconName = keyof typeof ICONS;

function Glyph({ name, size = 24, color }: { name: IconName; size?: number; color?: string }) {
	const ReiconIcon = ICONS[name];
	return <ReiconIcon size={size} color={color} />;
}

export const Icon = withUniwind(Glyph);

/** A theme color for an SVG fill, which className cannot reach. */
export function useColor(name: string): string | undefined {
	const value = useCSSVariable(name);
	return typeof value === "string" ? value : undefined;
}

/** Quipu's leaf. */
export function Logo({ size }: { size: number }) {
	const leaf = useColor("--color-logo-leaf");
	const accent = useColor("--color-logo-accent");
	return (
		<Svg width={size} height={size} viewBox="0 0 1024 1024">
			<Path
				fill={leaf}
				d="M230 442c70-17 151 2 213 42 77 49 117 148 111 257-1.321 24-5 39-24 44-33 8.25-69 10.75-104 2-134-33.5-208-123-217-267-1.6-25.6-4-50 2-63 4-8 10-13 19-15"
			/>
			<Path
				fill={accent}
				d="M774 237c13-1.5 26 7 29 28 8 56 18 102 18 143 0 145-64 258-189 328-16 8.96-27 3-27-12 0-99-27-180-85-241-6-6.31-7-11-4-23 30.75-123 126-207.77 258-223"
			/>
		</Svg>
	);
}
