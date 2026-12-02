import DateTimePicker from "@expo/ui/community/datetime-picker";
import { useEffect, useState } from "react";
import { Linking, Pressable, Switch, Text, View } from "react-native";
import { ListRow } from "@/components/ui/list-row";
import {
	askPostNotifications,
	canPostNotifications,
} from "@/features/detection/notification-permission";
import { useThemeColor } from "@/lib/use-theme-color";
import { DEFAULT_REMINDER, getReminder, setReminder } from "../../../modules/quipu-detection";

function clockText(hour: number, minute: number) {
	return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function ReminderRow() {
	const primary = useThemeColor("--color-primary");
	const [reminder, setReminderState] = useState(DEFAULT_REMINDER);
	const [denied, setDenied] = useState(false);
	const [picking, setPicking] = useState<Date | null>(null);

	useEffect(() => {
		let alive = true;
		void Promise.all([getReminder(), canPostNotifications()]).then(([saved, canPost]) => {
			if (!alive) return;
			setReminderState(saved);
			setDenied(saved.enabled && !canPost);
		});
		return () => {
			alive = false;
		};
	}, []);

	async function toggle(enabled: boolean) {
		const granted = !enabled || (await askPostNotifications());
		setDenied(!granted);
		if (!granted) return;
		setReminderState({ ...reminder, enabled });
		await setReminder(enabled, reminder.hour, reminder.minute);
	}

	async function setTime(hour: number, minute: number) {
		setReminderState({ ...reminder, hour, minute });
		await setReminder(reminder.enabled, hour, minute);
	}

	function openPicker() {
		const time = new Date();
		time.setHours(reminder.hour, reminder.minute, 0, 0);
		setPicking(time);
	}

	return (
		<View>
			<ListRow
				label="Recordatorio diario"
				sub={`A las ${clockText(reminder.hour, reminder.minute)}`}
				onPress={openPicker}
				right={
					<Switch
						value={reminder.enabled}
						onValueChange={(enabled) => void toggle(enabled)}
						trackColor={{ true: primary }}
						accessibilityLabel="Recordatorio diario"
					/>
				}
			/>
			{denied ? (
				<Pressable
					accessibilityRole="button"
					onPress={() => void Linking.openSettings()}
					className="min-h-11 justify-center active:opacity-60"
				>
					<Text className="text-[13px] text-warning-foreground underline">
						Activa las notificaciones en Ajustes
					</Text>
				</Pressable>
			) : null}
			{picking ? (
				<DateTimePicker
					mode="time"
					is24Hour
					value={picking}
					accentColor={primary}
					onValueChange={(_, picked) => {
						setPicking(null);
						void setTime(picked.getHours(), picked.getMinutes());
					}}
					onDismiss={() => setPicking(null)}
				/>
			) : null}
		</View>
	);
}
