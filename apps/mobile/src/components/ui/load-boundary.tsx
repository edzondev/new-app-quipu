import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { Component, type ReactNode, Suspense } from "react";
import { LoadError } from "@/components/ui/load-error";
import { LoadTimeout } from "@/components/ui/load-timeout";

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
