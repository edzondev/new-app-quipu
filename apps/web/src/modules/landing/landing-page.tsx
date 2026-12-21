import { useEffect } from "react";
import { startLanding } from "./landing";
import html from "./landing.html?raw";

/** The design's HTML as is: its script moves the DOM by hand, so React does not own this markup. */
export function LandingPage() {
	useEffect(() => startLanding(), []);
	return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
