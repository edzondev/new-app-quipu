import { getAuthErrorMessage } from "@quipu/backend/shared/auth-errors";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { useToast } from "@/components/ui/toast";
import { authClient, sendSignInCode } from "@/lib/auth-client";
import { useResendClock } from "./use-resend-clock";
import { CODE_LENGTH, otpDigits, RESEND_SECONDS } from "./validation";

const OFFLINE_TEXT = "Sin conexión. Revisa tu señal.";
const WRONG_CODE_ERRORS = ["INVALID_OTP", "OTP_EXPIRED", "TOO_MANY_ATTEMPTS"];

export function useVerifyCode(email: string) {
	const [code, setCode] = useState("");
	const [message, setMessage] = useState<string | null>(null);
	const [wrong, setWrong] = useState(false);
	const [verifying, setVerifying] = useState(false);
	const [resending, setResending] = useState(false);
	const resend = useResendClock(RESEND_SECONDS);
	const toast = useToast();

	// A good code changes the session and the guard moves to the next screen by itself.
	async function verify(otp: string) {
		setVerifying(true);
		try {
			const { error } = await authClient.signIn.emailOtp({ email, otp });
			if (!error) return;
			setVerifying(false);
			setWrong(true);
			setMessage(getAuthErrorMessage(error));
			// A3 of the design: a warning vibration for a wrong or expired code. No shake, no red.
			if (error.code && WRONG_CODE_ERRORS.includes(error.code)) {
				void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
			}
		} catch {
			// The call rejected instead of answering: no server response, almost always no network.
			setVerifying(false);
			setWrong(true);
			toast.show(OFFLINE_TEXT, true);
		}
	}

	function changeCode(text: string) {
		const next = otpDigits(text);
		// Android re-emits the same text when the keyboard closes; that must not verify again.
		if (next === code) return;
		setCode(next);
		setWrong(false);
		setMessage(null);
		if (next.length === CODE_LENGTH && !verifying) void verify(next);
	}

	async function resendCode() {
		if (resending) return;
		setResending(true);
		try {
			const { error } = await sendSignInCode(email);
			if (error) {
				setMessage(getAuthErrorMessage(error));
				return;
			}
			setCode("");
			setWrong(false);
			setMessage(null);
			resend.restart();
		} catch {
			toast.show(OFFLINE_TEXT, true);
		} finally {
			setResending(false);
		}
	}

	return {
		code,
		changeCode,
		message,
		wrong,
		resending,
		resendCode,
		secondsLeft: resend.left,
		toastView: toast.view,
	};
}
