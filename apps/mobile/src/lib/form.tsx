import {
	type AnyFieldLikeMetaBase,
	createFormHook,
	createFormHookContexts,
	useStore,
} from "@tanstack/react-form";
import { useRef } from "react";
import { Text, TextInput, type TextInputProps, View } from "react-native";

const { fieldContext, formContext, useFieldContext } = createFormHookContexts();

type InputProps = Omit<TextInputProps, "value" | "onChangeText" | "onBlur" | "editable">;

/** A field error is a Zod issue (from its validator) or a message from the server. */
function readMessage(error: unknown): string {
	if (typeof error === "string") return error;
	if (
		typeof error === "object" &&
		error &&
		"message" in error &&
		typeof error.message === "string"
	) {
		return error.message;
	}
	return "";
}

function FieldError() {
	const field = useFieldContext<string>();
	const message = readMessage(field.state.meta.errors[0]);
	return message ? (
		<Text className="mt-3 font-sans text-sm text-warning-foreground">{message}</Text>
	) : null;
}

function useIsSubmitting() {
	const field = useFieldContext<string>();
	return useStore(field.form.store, (state) => state.isSubmitting);
}

/** Without a label it is the one-line box of «Escribir». `editable={false}` locks it. */
function TextField({
	label,
	editable = true,
	...input
}: InputProps & { label?: string; editable?: boolean }) {
	const field = useFieldContext<string>();
	const isSubmitting = useIsSubmitting();
	return (
		<View>
			{label ? <Text className="mb-2 ml-1 font-sans text-sm text-foreground">{label}</Text> : null}
			<TextInput
				className="h-14 rounded-2xl bg-muted px-4.5 font-sans text-base text-foreground"
				placeholderTextColorClassName="accent-muted-foreground"
				cursorColorClassName="accent-primary"
				value={field.state.value}
				onChangeText={field.handleChange}
				onBlur={field.handleBlur}
				editable={editable && !isSubmitting}
				{...input}
			/>
			<FieldError />
		</View>
	);
}

/** The big «S/ 0.00» amount of the design. */
function AmountField(input: InputProps) {
	const field = useFieldContext<string>();
	const isSubmitting = useIsSubmitting();
	return (
		<View>
			<View className="flex-row items-start py-5">
				<Text className="mt-2 mr-1.5 font-sans text-xl text-muted-foreground">S/</Text>
				<TextInput
					className="flex-1 font-sans text-6xl text-foreground tabular-nums"
					placeholderTextColorClassName="accent-muted-foreground"
					cursorColorClassName="accent-primary"
					placeholder="0.00"
					keyboardType="decimal-pad"
					value={field.state.value}
					onChangeText={field.handleChange}
					onBlur={field.handleBlur}
					editable={!isSubmitting}
					{...input}
				/>
			</View>
			<FieldError />
		</View>
	);
}

export const { useAppForm } = createFormHook({
	fieldContext,
	formContext,
	fieldComponents: { TextField, AmountField, FieldError },
	formComponents: {},
});

/** Shows a server error under a field, as if its validator had failed. Typing or submitting again clears it. */
export function showFieldError<TName extends string>(
	form: {
		setFieldMeta: (
			field: TName,
			updater: (meta: AnyFieldLikeMetaBase) => AnyFieldLikeMetaBase,
		) => void;
	},
	field: TName,
	message: string,
) {
	form.setFieldMeta(field, (meta) => ({
		...meta,
		errorMap: { ...meta.errorMap, onSubmit: message },
	}));
}

/**
 * Runs `run` only if the previous call has finished. The button and the keyboard's submit key can both fire,
 * and TanStack Form runs onSubmit again if handleSubmit is called while a submit is in flight (#2467).
 */
export function useOneAtATime(run: () => Promise<void>) {
	const running = useRef(false);
	return async () => {
		if (running.current) return;
		running.current = true;
		try {
			await run();
		} finally {
			running.current = false;
		}
	};
}
