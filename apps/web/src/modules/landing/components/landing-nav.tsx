import { Link } from "@tanstack/react-router";
import { MenuIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { ThemeToggle } from "#/components/theme-toggle";
import { Button } from "#/components/ui/button";
import {
	Drawer,
	DrawerHeader,
	DrawerPanel,
	DrawerPopup,
	DrawerTitle,
	DrawerTrigger,
} from "#/components/ui/drawer";
import { NAV, NAV_LINKS } from "../landing-data";
import { Brand, SignUpButton } from "./preview-parts";

/** Height of the line, from the top of the screen, where the pill floats. */
const NAV_LINE = 40;

/** True while a section marked `data-nav-dark` is under the pill. */
function useOverDark() {
	const [overDark, setOverDark] = useState(false);
	useEffect(() => {
		const sections = document.querySelectorAll("[data-nav-dark]");
		const under = new Set<Element>();
		let observer: IntersectionObserver | undefined;
		const watch = () => {
			observer?.disconnect();
			under.clear();
			observer = new IntersectionObserver(
				(entries) => {
					for (const entry of entries) {
						if (entry.isIntersecting) under.add(entry.target);
						else under.delete(entry.target);
					}
					setOverDark(under.size > 0);
				},
				{
					rootMargin: `-${NAV_LINE}px 0px -${Math.max(0, window.innerHeight - NAV_LINE - 1)}px 0px`,
				},
			);
			for (const section of sections) observer.observe(section);
		};
		watch();
		addEventListener("resize", watch);
		return () => {
			observer?.disconnect();
			removeEventListener("resize", watch);
		};
	}, []);
	return overDark;
}

const LINK = "nav-ghost rounded-full px-3 text-[13px] font-semibold";

export function LandingNav() {
	const [open, setOpen] = useState(false);
	const overDark = useOverDark();

	return (
		<header className="fixed inset-x-0 top-3 z-40 flex justify-center px-3 sm:top-4">
			<nav
				aria-label={NAV.label}
				data-over-dark={overDark ? "" : undefined}
				className="landing-nav flex h-14 w-full max-w-240 items-center justify-between gap-2 rounded-full border ps-3 pe-1.5 sm:ps-4"
			>
				<a href="#contenido" aria-label={NAV.home} className="rounded-full">
					<span className="block origin-left scale-[0.82]">
						<Brand />
					</span>
				</a>
				<div className="hidden items-center lg:flex">
					{NAV_LINKS.map(({ href, label }) => (
						<Button
							key={href}
							variant="ghost"
							size="xl"
							render={<a href={href} />}
							className={LINK}
						>
							{label}
						</Button>
					))}
				</div>
				<div className="flex items-center gap-1">
					<Button variant="ghost" size="xl" render={<Link to="/sign-in" />} className={LINK}>
						{NAV.signIn}
					</Button>
					<SignUpButton
						size="xl"
						className="nav-cta hidden rounded-full px-4 text-[13px] sm:inline-flex"
					>
						{NAV.signUp}
					</SignUpButton>
					<span className="nav-ghost hidden rounded-full sm:inline-flex">
						<ThemeToggle />
					</span>
					<Drawer position="left" open={open} onOpenChange={setOpen}>
						<DrawerTrigger
							render={
								<Button
									variant="ghost"
									size="icon-xl"
									aria-label={NAV.menuLabel}
									className="nav-ghost rounded-full lg:hidden"
								/>
							}
						>
							<MenuIcon />
						</DrawerTrigger>
						<DrawerPopup variant="straight" showCloseButton>
							<DrawerHeader>
								<DrawerTitle>{NAV.menu}</DrawerTitle>
							</DrawerHeader>
							<DrawerPanel>
								<nav aria-label={NAV.mobileLabel} className="flex flex-col gap-1">
									{NAV_LINKS.map(({ href, label }) => (
										<Button
											key={href}
											variant="ghost"
											size="xl"
											render={<a href={href} />}
											onClick={() => setOpen(false)}
											className="justify-start px-3 text-[15px] font-semibold"
										>
											{label}
										</Button>
									))}
									<SignUpButton size="xl" className="mt-3 rounded-full text-[15px]">
										{NAV.signUp}
									</SignUpButton>
									<div className="mt-2 sm:hidden">
										<ThemeToggle />
									</div>
								</nav>
							</DrawerPanel>
						</DrawerPopup>
					</Drawer>
				</div>
			</nav>
		</header>
	);
}
