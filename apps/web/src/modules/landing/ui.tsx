export function Check() {
	return (
		<svg
			viewBox="0 0 16 16"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<path d="M3 8.5l3 3 7-7" />
		</svg>
	);
}

export function Arrow() {
	return (
		<span className="arr" aria-hidden="true">
			<svg
				width="13"
				height="13"
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
				strokeLinejoin="round"
			>
				<path d="M3 8h10M9 4l4 4-4 4" />
			</svg>
		</span>
	);
}

declare module "react" {
	interface CSSProperties {
		[key: `--${string}`]: string | number | undefined;
	}
}

/** The design's entrance delay, `--d`. */
export const d = (delay: string) => ({ "--d": delay });
