import {
	type RefObject,
	useEffect,
	useEffectEvent,
	useLayoutEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";

const REDUCED = "(prefers-reduced-motion: reduce)";
const MOUSE = "(pointer: fine) and (prefers-reduced-motion: no-preference)";
/** Counting a sum in soles takes this long (600–900 ms). */
const COUNT_MS = 800;

/** Whether a media query matches. The server, which cannot know, answers false. */
export function useMedia(query: string): boolean {
	return useSyncExternalStore(
		(onChange) => {
			const list = matchMedia(query);
			list.addEventListener("change", onChange);
			return () => list.removeEventListener("change", onChange);
		},
		() => matchMedia(query).matches,
		() => false,
	);
}

/** True when the person asked for less motion. */
export function useReducedMotion(): boolean {
	return useMedia(REDUCED);
}

/** Support for animations tied to scroll, and hydration, never change while the page is open. */
function subscribeNever() {
	return () => {};
}

/**
 * True once the page runs in the browser and motion is allowed. Until then every mockup is
 * painted finished, which is also what less motion and the server show.
 */
export function useMotionReady(): boolean {
	const hydrated = useSyncExternalStore(
		subscribeNever,
		() => true,
		() => false,
	);
	const reduced = useReducedMotion();
	return hydrated && !reduced;
}

/** True while the element is on screen (or within `margin` of it). */
export function useInView(ref: RefObject<Element | null>, margin = "0px"): boolean {
	const [inView, setInView] = useState(false);
	useEffect(() => {
		const element = ref.current;
		if (!element) return;
		const observer = new IntersectionObserver(
			([entry]) => setInView(entry?.isIntersecting ?? false),
			{
				rootMargin: margin,
			},
		);
		observer.observe(element);
		return () => observer.disconnect();
	}, [ref, margin]);
	return inView;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * How far a tall section is through its pinned part (0 when its top reaches the top of the
 * screen, 1 when its bottom reaches the bottom), measured once per frame while it is on screen.
 * The continuous motion is CSS; this only tells the steps when to change.
 */
export function useScrollProgress(
	ref: RefObject<HTMLElement | null>,
	onProgress: (progress: number) => void,
	enabled: boolean,
) {
	const report = useEffectEvent(onProgress);
	useEffect(() => {
		const element = ref.current;
		if (!element || !enabled) return;
		let frame = 0;
		const update = () => {
			frame = 0;
			const { top, height } = element.getBoundingClientRect();
			report(clamp(-top / Math.max(1, height - window.innerHeight)));
		};
		const schedule = () => {
			frame ||= requestAnimationFrame(update);
		};
		const stop = () => {
			removeEventListener("scroll", schedule);
			removeEventListener("resize", schedule);
		};
		const observer = new IntersectionObserver(([entry]) => {
			stop();
			if (!entry?.isIntersecting) return;
			addEventListener("scroll", schedule, { passive: true });
			addEventListener("resize", schedule);
			schedule();
		});
		observer.observe(element);
		return () => {
			observer.disconnect();
			stop();
			cancelAnimationFrame(frame);
		};
	}, [ref, enabled]);
}

/**
 * True where the scroll camera runs: the browser ties animations to scroll and the person allows
 * motion. Elsewhere the camera is shown still, every step at once (landing.css).
 */
export function useScrollCamera(): boolean {
	const ready = useMotionReady();
	const supported = useSyncExternalStore(
		subscribeNever,
		() => CSS.supports("animation-timeline", "view()"),
		() => false,
	);
	return supported && ready;
}

/** Writes --mx and --my (−1 to 1) on the element while a mouse moves over it, once per frame. */
export function usePointerParallax(ref: RefObject<HTMLElement | null>) {
	useEffect(() => {
		const element = ref.current;
		if (!element || !matchMedia(MOUSE).matches) return;
		let frame = 0;
		let x = 0;
		let y = 0;
		const write = () => {
			frame = 0;
			element.style.setProperty("--mx", x.toFixed(3));
			element.style.setProperty("--my", y.toFixed(3));
		};
		const move = (event: PointerEvent) => {
			x = (event.clientX / window.innerWidth) * 2 - 1;
			y = (event.clientY / window.innerHeight) * 2 - 1;
			frame ||= requestAnimationFrame(write);
		};
		element.addEventListener("pointermove", move);
		return () => {
			element.removeEventListener("pointermove", move);
			cancelAnimationFrame(frame);
		};
	}, [ref]);
}

/**
 * Blocks marked `data-reveal` inside the element appear when they first come on screen. The ones
 * already on screen are marked before the first paint, so nothing that was visible blinks.
 */
export function useReveal(ref: RefObject<HTMLElement | null>) {
	useLayoutEffect(() => {
		const root = ref.current;
		if (!root) return;
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					entry.target.setAttribute("data-shown", "");
					observer.unobserve(entry.target);
				}
			},
			{ rootMargin: "0px 0px -12% 0px" },
		);
		for (const block of root.querySelectorAll("[data-reveal]")) {
			if (block.getBoundingClientRect().top < window.innerHeight)
				block.setAttribute("data-shown", "");
			else observer.observe(block);
		}
		root.setAttribute("data-reveal-ready", "");
		return () => observer.disconnect();
	}, [ref]);
}

/** cubic-bezier(0.22, 1, 0.36, 1), the curve of every entrance, close enough for a count. */
const easeOut = (t: number) => 1 - (1 - t) ** 4;

/**
 * Cents that count to `target` every time it changes: whole cents, always two decimals when
 * formatted, no jumps back. The first value is `target` itself, so the server paints it as is.
 */
export function useCountTo(target: number): number {
	const reduced = useReducedMotion();
	const [shown, setShown] = useState(target);
	const last = useRef(target);
	useEffect(() => {
		const from = last.current;
		if (from === target || reduced) return;
		const start = performance.now();
		let frame = requestAnimationFrame(function tick(now) {
			const t = Math.min(1, (now - start) / COUNT_MS);
			last.current = Math.round(from + (target - from) * easeOut(t));
			setShown(last.current);
			if (t < 1) frame = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(frame);
	}, [target, reduced]);
	return reduced ? target : shown;
}
