import { type UseMutationOptions, useMutation } from "@tanstack/react-query";
import { useRef } from "react";

/**
 * A mutation that ignores a call while another one runs. `isPending` disables the button a render
 * later, and by then a fast double click has already saved twice.
 */
export function useSingleMutation<TData, TError = Error, TVariables = void>(
	options: UseMutationOptions<TData, TError, TVariables>,
) {
	const running = useRef(false);
	const mutation = useMutation(options);

	function mutate(variables: TVariables) {
		if (running.current) return;
		running.current = true;
		mutation.mutate(variables, {
			onSettled: () => {
				running.current = false;
			},
		});
	}

	return { ...mutation, mutate };
}
