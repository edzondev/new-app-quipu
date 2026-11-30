import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { Component, type ReactNode, Suspense, useEffect, useEffectEvent } from "react";
import { Text, View } from "react-native";
import ArrowRotate from "reicon-react-native/icons/ArrowRotate";
import { Button } from "@/components/ui/button";
import { useThemeColor } from "@/lib/use-theme-color";

// O1: past this a load stops waiting. Convex never gives up on a query without network, so nothing else ends it.
const LOAD_TIMEOUT_MS = 8000;

/** Shows `children` (the skeleton) and calls `onTimeout` once it has been up for 8 s. */
export function LoadTimeout({
	onTimeout,
	children,
}: {
	onTimeout: () => void;
	children: ReactNode;
}) {
	const timeout = useEffectEvent(onTimeout);
	useEffect(() => {
		const timer = setTimeout(timeout, LOAD_TIMEOUT_MS);
		return () => clearTimeout(timer);
	}, []);
	return children;
}

/** O3: what did not load, that nothing was lost, and «Reintentar». */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
	const iconColor = useThemeColor("--color-primary-foreground");

	return (
		<View testID="load-error" accessibilityRole="alert" className="pt-16">
			<Text className="text-[30px] leading-[34.5px] font-semibold text-foreground">{message}</Text>
			<Text className="mt-2.5 text-sm leading-[21px] text-muted-foreground">
				Tus datos están a salvo. Prueba otra vez.
			</Text>
			<View className="mt-6 self-start">
				<Button
					label="Reintentar"
					icon={<ArrowRotate size={18} color={iconColor} />}
					testID="load-error-retry"
					onPress={onRetry}
				/>
			</View>
		</View>
	);
}

type Props = { message: string; fallback: ReactNode; onReset: () => void; children: ReactNode };
type State = { failed: boolean };

/** A failed query or cycle opening throws during render, and a load can hang: both end in O3 instead. */
class FailedBoundary extends Component<Props, State> {
	state: State = { failed: false };

	static getDerivedStateFromError(): State {
		return { failed: true };
	}

	fail = () => this.setState({ failed: true });

	retry = () => {
		// The failed queries are reset first, or mounting the children again would read the same error.
		this.props.onReset();
		this.setState({ failed: false });
	};

	render() {
		if (this.state.failed) return <LoadError message={this.props.message} onRetry={this.retry} />;
		return (
			<Suspense fallback={<LoadTimeout onTimeout={this.fail}>{this.props.fallback}</LoadTimeout>}>
				{this.props.children}
			</Suspense>
		);
	}
}

/** What a screen shows while its data loads (`fallback`, O1) and when it cannot load (`message`, O3). */
export function LoadBoundary({
	message,
	fallback = null,
	children,
}: {
	message: string;
	fallback?: ReactNode;
	children: ReactNode;
}) {
	return (
		<QueryErrorResetBoundary>
			{({ reset }) => (
				<FailedBoundary message={message} fallback={fallback} onReset={reset}>
					{children}
				</FailedBoundary>
			)}
		</QueryErrorResetBoundary>
	);
}
