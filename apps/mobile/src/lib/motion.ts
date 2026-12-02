import { Easing, FadeIn, FadeOut, Keyframe, LinearTransition } from "react-native-reanimated";

// Every animation reads from here. Reanimated defaults to ReduceMotion.System, so with the
// system setting on these jump straight to their end value.

export const DURATION = { fast: 120, base: 200 } as const;

export const easeOut = Easing.bezier(0.23, 1, 0.32, 1);

/** No bounce. Reanimated 4 reads `duration` as perceptual: the real run is about 1.5× longer. */
export const SPRING = {
	snappy: { duration: 250, dampingRatio: 1 },
	smooth: { duration: 400, dampingRatio: 1 },
} as const;

// A new Keyframe per call: `delay` changes the instance it is called on.
function rise(delay: number) {
	return new Keyframe({
		0: { opacity: 0, transform: [{ translateY: 8 }] },
		100: { opacity: 1, transform: [{ translateY: 0 }], easing: easeOut },
	})
		.duration(280)
		.delay(delay);
}

/** New content arrives: fades in and rises 8 px. */
export const enter = rise(0);

/** The blocks of a screen come one after another, 40 ms apart. */
export const enterAt = (index: number) => rise(index * 40);

/** Content leaves: only fades, faster than it came. */
export const exit = FadeOut.duration(DURATION.fast);

/** For things that should not move while they appear (an overlay, a spinner). */
export const fadeIn = FadeIn.duration(DURATION.base).easing(easeOut);

/** The tab pill: a plain 150 ms fade in and out. */
export const fadeQuick = FadeIn.duration(150).easing(easeOut);
export const fadeQuickOut = FadeOut.duration(150);

/** Neighbours slide to their new place when something above them opens or closes. */
export const layout = LinearTransition.springify(SPRING.smooth.duration).dampingRatio(
	SPRING.smooth.dampingRatio,
);
