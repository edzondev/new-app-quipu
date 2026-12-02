import { getAuthErrorMessage } from "@quipu/backend/shared/auth-errors";
import { router } from "expo-router";
import { useState } from "react";
import { sendSignInCode } from "@/lib/auth-client";
import { emailError } from "./validation";

export function useSignIn() {
	const [email, setEmail] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [sending, setSending] = useState(false);

	function changeEmail(text: string) {
		setEmail(text);
		setError(null);
	}

	async function submit() {
		if (sending) return;
		const problem = emailError(email);
		setError(problem);
		if (problem !== null) return;
		setSending(true);
		try {
			const { error: sendError } = await sendSignInCode(email.trim());
			if (sendError) setError(getAuthErrorMessage(sendError));
			else
				router.push({
					pathname: "/verify-code",
					params: { email: email.trim() },
				});
		} catch {
			setError(getAuthErrorMessage(null));
		} finally {
			setSending(false);
		}
	}

	return { email, changeEmail, error, sending, submit };
}
