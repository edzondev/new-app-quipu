import { Text, View } from "react-native";
import { Avatar } from "@/components/ui/avatar";

export function ProfileHeader({ name, email }: { name: string; email: string }) {
	return (
		<View className="mt-2 flex-row items-center gap-3.5">
			<Avatar name={name} large />
			<View className="min-w-0 flex-1">
				<Text className="text-[17px] font-semibold text-foreground" numberOfLines={1}>
					{name}
				</Text>
				<Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
					{email}
				</Text>
			</View>
		</View>
	);
}
