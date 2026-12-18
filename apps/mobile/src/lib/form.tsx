import {
	type AnyFieldLikeMetaBase,
	createFormHook,
	createFormHookContexts,
	useStore,
} from "@tanstack/react-form";
import { ConvexError } from "convex/values";
import { getNetworkStateAsync } from "expo-network";
import { type ComponentProps, useRef, useState } from "react";
import { View } from "react-native";
import type { Envelope } from "./budget";
import { errorText } from "./errors";
import { AmountInput, Button, ConceptInput, EnvelopePicker, Field, Help } from "./ui";

const { fieldContext, formContext, useFieldContext, useFormContext } = createFormHookContexts();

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
	const field = useFieldContext<unknown>();
	const message = readMessage(field.state.meta.errors[0]);
	return message ? (
		<View className="mt-2">
			<Help warn>{message}</Help>
		</View>
	) : null;
}

function TextField(input: Omit<ComponentProps<typeof Field>, "value" | "onChangeText" | "onBlur">) {
	const field = useFieldContext<string>();
	return (
		<View>
			<Field
				{...input}
				value={field.state.value}
				onChangeText={field.handleChange}
				onBlur={field.handleBlur}
			/>
			<FieldError />
		</View>
	);
}

function AmountField() {
	const field = useFieldContext<string>();
	return (
		<View>
			<AmountInput value={field.state.value} onChangeText={field.handleChange} />
			<FieldError />
		</View>
	);
}

/** `placeholder`: what the movement is called while it has no concept. */
function ConceptField({ placeholder }: { placeholder: string }) {
	const field = useFieldContext<string>();
	return (
		<ConceptInput
			value={field.state.value}
			onChangeText={field.handleChange}
			placeholder={placeholder}
		/>
	);
}

function EnvelopeField() {
	const field = useFieldContext<Envelope>();
	return <EnvelopePicker value={field.state.value} onChange={field.handleChange} />;
}

/** Sends its form, once at a time. `waiting`: something is still missing to send it. */
function SubmitButton({ label, waiting }: { label: string; waiting?: boolean }) {
	const form = useFormContext();
	const submit = useOneAtATime(() => form.handleSubmit());
	const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
	return <Button label={label} waiting={waiting || isSubmitting} onPress={submit} />;
}

export const { useAppForm } = createFormHook({
	fieldContext,
	formContext,
	fieldComponents: { TextField, AmountField, ConceptField, EnvelopeField, FieldError },
	formComponents: { SubmitButton },
});

type FormWithFields<TName extends string> = {
	setFieldMeta: (
		field: TName,
		updater: (meta: AnyFieldLikeMetaBase) => AnyFieldLikeMetaBase,
	) => void;
};

/** Shows a server error under a field, as if its validator had failed. Typing or submitting again clears it. */
export function showFieldError<TName extends string>(
	form: FormWithFields<TName>,
	field: TName,
	message: string,
) {
	form.setFieldMeta(field, (meta) => ({
		...meta,
		errorMap: { ...meta.errorMap, onSubmit: message },
	}));
}

export async function isOffline() {
	const { isConnected, isInternetReachable } = await getNetworkStateAsync();
	return isConnected === false || isInternetReachable === false;
}

/**
 * Convex keeps a change made without a connection and sends it when it comes back. Here the person is
 * told instead, so that nothing is saved later without them seeing it.
 */
export async function requireConnection() {
	if (await isOffline()) throw new ConvexError("Sin conexión. Inténtalo cuando vuelva.");
}

/** What a form saves. If it fails, the reason shows in amber under `field`. */
export async function saveForm<TName extends string>(
	form: FormWithFields<TName>,
	field: TName,
	run: () => Promise<void>,
) {
	try {
		await requireConnection();
		await run();
	} catch (caught) {
		showFieldError(form, field, errorText(caught));
	}
}

/** A button that saves without a form: once at a time, and with the reason when it fails. */
export function useSave() {
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const save = useOneAtATime(async (run: () => Promise<void>) => {
		setSaving(true);
		setError("");
		try {
			await requireConnection();
			await run();
		} catch (caught) {
			setError(errorText(caught));
		}
		setSaving(false);
	});
	return { save, saving, error, setError };
}

/**
 * Runs `run` only if the previous call has finished. The button and the keyboard's submit key can both fire,
 * and TanStack Form runs onSubmit again if handleSubmit is called while a submit is in flight (#2467).
 */
export function useOneAtATime<Args extends unknown[]>(run: (...args: Args) => Promise<void>) {
	const running = useRef(false);
	return async (...args: Args) => {
		if (running.current) return;
		running.current = true;
		try {
			await run(...args);
		} finally {
			running.current = false;
		}
	};
}
