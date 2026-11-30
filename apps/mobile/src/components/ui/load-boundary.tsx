import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { Component, type ReactNode, Suspense } from "react";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";

type Props = { message: string; onReset: () => void; children: ReactNode };
type State = { failed: boolean };

/** A failed query or cycle opening throws during render: this shows P3 (what failed, and «Reintentar») instead of crashing. */
class FailedBoundary extends Component<Props, State> {
	state: State = { failed: false };

	static getDerivedStateFromError(): State {
		return { failed: true };
	}

	retry = () => {
		// The failed queries are reset first, or mounting the children again would read the same error.
		this.props.onReset();
		this.setState({ failed: false });
	};

	render() {
		if (!this.state.failed) return this.props.children;
		return (
			<View accessibilityRole="alert" className="gap-3 pt-6">
				<Text className="text-[15px] font-semibold text-warning-foreground">
					{this.props.message}
				</Text>
				<Button label="Reintentar" variant="secondary" onPress={this.retry} />
			</View>
		);
	}
}

/** What a screen shows while its data loads (`fallback`, P1) and when it cannot load (`message`, P3). */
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
				<FailedBoundary message={message} onReset={reset}>
					<Suspense fallback={fallback}>{children}</Suspense>
				</FailedBoundary>
			)}
		</QueryErrorResetBoundary>
	);
}
