import { useEffect, useRef, useState } from "react";

/** Counts from 0 to `to` the first time it enters the screen. The server shows the final amount. */
export function CountUp({ to }: { to: number }) {
	const ref = useRef<HTMLSpanElement>(null);
	const [value, setValue] = useState(to);

	useEffect(() => {
		const el = ref.current;
		if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		setValue(0);
		let frame = 0;
		const io = new IntersectionObserver(
			([entry]) => {
				if (!entry?.isIntersecting) return;
				io.disconnect();
				const t0 = performance.now();
				const tick = (now: number) => {
					const k = Math.min(1, (now - t0) / 1400);
					setValue(to * (1 - Math.pow(1 - k, 4)));
					if (k < 1) frame = requestAnimationFrame(tick);
				};
				frame = requestAnimationFrame(tick);
			},
			{ rootMargin: "0px 0px -12% 0px", threshold: 0.15 },
		);
		io.observe(el);
		return () => {
			io.disconnect();
			cancelAnimationFrame(frame);
		};
	}, [to]);

	return <span ref={ref}>{value.toFixed(2)}</span>;
}
