import { d } from "./ui";

export function Header() {
	return (
		<header className="nav in" style={d(".05s")}>
			<a className="logo" href="#top" aria-label="Quipu, inicio">
				<svg viewBox="203 232 622 565" aria-hidden="true">
					<path
						className="mk"
						fill="#fbf0e2"
						d="M230 442c70-17 151 2 213 42 77 49 117 148 111 257-1.321 24-5 39-24 44-33 8.25-69 10.75-104 2-134-33.5-208-123-217-267-1.6-25.6-4-50 2-63 4-8 10-13 19-15"
					/>
					<path
						fill="#c4582b"
						d="M774 237c13-1.5 26 7 29 28 8 56 18 102 18 143 0 145-64 258-189 328-16 8.96-27 3-27-12 0-99-27-180-85-241-6-6.31-7-11-4-23 30.75-123 126-207.77 258-223"
					/>
				</svg>
				Quipu
			</a>
			<nav className="nav-links" aria-label="Secciones">
				<a href="#como-funciona">Cómo funciona</a>
				<a href="#parejas">Para parejas</a>
				<a href="#precios">Precios</a>
				<a href="#preguntas">Preguntas</a>
			</nav>
			<a className="enter" href="/sign-in">
				Entrar
			</a>
			<a className="btn btn-primary btn-sm" href="/sign-in">
				Empezar gratis
			</a>
		</header>
	);
}
