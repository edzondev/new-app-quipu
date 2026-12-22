import { useEffect } from "react";
import { toggleTheme, useLightTheme } from "./theme";

function ThemeButton() {
	const light = useLightTheme();

	useEffect(() => {
		const meta = document.querySelector<HTMLMetaElement>("meta[name=theme-color]");
		if (meta) meta.content = light ? "#faf6f0" : "#151210";
	}, [light]);

	return (
		<button
			className="theme"
			type="button"
			aria-label={light ? "Cambiar a modo oscuro" : "Cambiar a modo claro"}
			onClick={toggleTheme}
		>
			<span className="ic">
				<svg
					className="sun"
					viewBox="0 0 20 20"
					width="18"
					height="18"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.6"
					strokeLinecap="round"
					aria-hidden="true"
				>
					<circle cx="10" cy="10" r="3.6" />
					<path d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4" />
				</svg>
				<svg
					className="moon"
					viewBox="0 0 20 20"
					width="18"
					height="18"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.6"
					strokeLinejoin="round"
					aria-hidden="true"
				>
					<path d="M16.5 12.4A7 7 0 0 1 7.6 3.5a7 7 0 1 0 8.9 8.9Z" />
				</svg>
			</span>
			<span className="tl">{light ? "Modo oscuro" : "Modo claro"}</span>
		</button>
	);
}

export function Footer() {
	return (
		<footer>
			<div className="wrap">
				<span>Quipu · Finanzas personales en soles</span>
				<ThemeButton />
				<nav aria-label="Legal">
					<a href="/terminos">Términos</a>
					<a href="/privacidad">Privacidad</a>
					<a href="/eliminar-cuenta">Eliminar cuenta</a>
				</nav>
				{/* The official notice (Anexo III, DS 006-2014-PCM): the law wants it on the home page. */}
				<a className="claims" href="/libro-de-reclamaciones">
					<img src="/libro-de-reclamaciones.png" alt="" width="92" height="56" />
					<span>
						Libro de
						<br />
						Reclamaciones
					</span>
				</a>
			</div>
		</footer>
	);
}
