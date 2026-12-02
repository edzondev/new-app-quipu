import {
	DEFAULT_START_DAY,
	describePayday,
	FREQUENCIES,
	type Frequency,
	FREQUENCY_LABELS,
	type getCyclePlan,
	getStartDayLabel,
	getStartDayTitle,
} from "@quipu/backend/shared/start-day";
import * as Haptics from "expo-haptics";
import { Text, View } from "react-native";
import Check from "reicon-react-native/icons/Check";
import { FieldError } from "@/components/ui/field";
import { MoneyField } from "@/components/ui/money-field";
import { PressableScale } from "@/components/ui/pressable-scale";
import { DayRow } from "@/features/cycle/day-row";
import { withForm } from "@/hooks/use-app-form";
import { useThemeColor } from "@/lib/use-theme-color";
import { EMPTY_VALUES, firstError } from "./onboarding-form-values";

const FREQUENCY_TEST_IDS: Record<Frequency, string> = {
	monthly: "onboarding-pay-monthly",
	biweekly: "onboarding-pay-biweekly",
	weekly: "onboarding-pay-weekly",
	variable: "onboarding-pay-none",
};

type CyclePlan = ReturnType<typeof getCyclePlan>;

export const StepCycle = withForm({
	defaultValues: EMPTY_VALUES,
	props: { plan: null as CyclePlan | null, onOpenDay: () => {} },
	render: function Render({ form, plan, onOpenDay }) {
		const background = useThemeColor("--color-background");

		return (
			<View>
				<Text className="text-[32px] leading-[35px] font-semibold text-foreground">
					¿Cada cuánto te pagan?
				</Text>
				<form.Field name="cycleStep.frequency">
					{(field) => (
						<View
							accessibilityRole="radiogroup"
							accessibilityLabel="Cada cuánto te pagan"
							className="mt-5 flex-row flex-wrap gap-2"
						>
							{FREQUENCIES.map((value) => {
								const checked = field.state.value === value;
								return (
									<PressableScale
										key={value}
										scale={0.985}
										accessibilityRole="radio"
										accessibilityState={{ checked }}
										testID={FREQUENCY_TEST_IDS[value]}
										onPress={() => {
											if (checked) return;
											void Haptics.selectionAsync();
											field.handleChange(value);
											form.setFieldValue("cycleStep.startDay", DEFAULT_START_DAY[value]);
											// The income field is hidden without a fixed pay: nothing typed there may block the step.
											if (value === "variable") form.setFieldValue("cycleStep.cycleIncome", "");
										}}
										className={`min-h-[52px] w-[48.5%] flex-row items-center gap-2 rounded-[14px] ${checked ? "border-2 border-foreground bg-muted px-2.5" : "border border-input px-[11px]"}`}
									>
										<View
											className={`size-5 items-center justify-center rounded-full ${checked ? "bg-foreground" : "border-[1.5px] border-muted-foreground"}`}
										>
											{checked ? <Check size={12} color={background} /> : null}
										</View>
										<Text className="min-w-0 shrink text-sm leading-[17px] font-semibold text-foreground">
											{FREQUENCY_LABELS[value]}
										</Text>
									</PressableScale>
								);
							})}
						</View>
					)}
				</form.Field>

				{plan && plan.frequency !== "variable" ? (
					<>
						<Text className="mt-[18px] text-[13.5px] font-medium text-muted-foreground">
							{getStartDayTitle(plan.cadence)}
						</Text>
						<View className="mt-0.5">
							<DayRow
								label={getStartDayLabel(plan.cadence, plan.cycleStartDay)}
								value="Cambiar"
								accessibilityLabel={`${getStartDayTitle(plan.cadence)} ${getStartDayLabel(plan.cadence, plan.cycleStartDay)}. Cambiar`}
								onPress={onOpenDay}
								testID="onboarding-pay-day"
							/>
						</View>
					</>
				) : null}

				{/* The region stays mounted so a screen reader announces what appears in it. */}
				<View
					accessibilityLiveRegion="polite"
					className={plan ? "mt-3 rounded-2xl bg-muted px-3.5 py-3" : undefined}
				>
					{plan ? (
						<>
							<Text className="text-[15px] leading-[20px] font-semibold text-foreground">
								{describePayday(plan.frequency, plan.cycleStartDay)}
							</Text>
							<Text className="mt-1 text-xs text-muted-foreground">
								Tu primer ciclo{"  "}
								<Text className="font-mono text-sm text-foreground">{plan.firstCycle}</Text>
							</Text>
							{plan.frequency === "variable" ? (
								<Text className="mt-1 text-xs text-muted-foreground">Lo cambias en Ajustes.</Text>
							) : null}
						</>
					) : null}
				</View>

				{plan && plan.frequency !== "variable" ? (
					<form.Field name="cycleStep.cycleIncome">
						{(field) => {
							const error = firstError(field.state.meta.errors);
							return (
								<>
									<Text className="mt-[18px] text-[13.5px] font-medium text-muted-foreground">
										¿Cuánto te pagan? · opcional
									</Text>
									<MoneyField
										value={field.state.value}
										onChange={field.handleChange}
										label="Cuánto te pagan, opcional"
										testID="onboarding-salary"
										invalid={error !== null}
									/>
									<Text className="mt-1.5 text-xs text-muted-foreground">
										Si varía, déjalo vacío.
									</Text>
									<FieldError>{error}</FieldError>
								</>
							);
						}}
					</form.Field>
				) : null}
			</View>
		);
	},
});
