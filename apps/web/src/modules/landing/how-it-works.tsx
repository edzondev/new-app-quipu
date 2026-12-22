import { CountUp } from "./count-up";
import { d } from "./ui";

export function HowItWorks() {
	return (
		<section className="sec" id="como-funciona">
			<div className="wrap">
				<div className="steps-head">
					<div>
						<h2 className="reveal" style={d(".06s")}>
							Un hábito sencillo,
							<br />
							<span className="alt">todo en un lugar.</span>
						</h2>
					</div>
					<p className="sub reveal" style={d(".12s")}>
						Nada de llenar formularios ni sacar cuentas a mano. Basta con decirlo.
					</p>
				</div>
				<div className="bento">
					<article className="tile t-say reveal">
						<div className="art">
							<div className="ui">
								<div className="say">
									<span className="mic">
										<svg
											viewBox="0 0 16 16"
											width="14"
											height="14"
											fill="none"
											stroke="currentColor"
											strokeWidth="1.6"
											strokeLinecap="round"
											aria-hidden="true"
										>
											<rect x="5.5" y="1.5" width="5" height="8" rx="2.5" />
											<path d="M3 7.5a5 5 0 0 0 10 0M8 12.5v2" />
										</svg>
									</span>
									<span>“Gasté 25 en el mercado”</span>
									<span className="wave" aria-hidden="true">
										<i />
										<i />
										<i />
										<i />
										<i />
									</span>
								</div>
								<div className="lbl">Quipu entendió: gasto</div>
								<div className="amt num">
									<small>S/</small>
									<CountUp to={25} />
								</div>
								<div className="chips">
									<span className="chip">Mercado</span>
									<span className="chip">Hoy</span>
									<span className="chip">
										<i style={{ background: "var(--needs)" }} />
										Necesidades
									</span>
								</div>
								<span className="save">Guardar</span>
							</div>
						</div>
						<div className="txt">
							<h3>Lo dices</h3>
							<p>
								El sueldo, el mercado, ese taxi. Dilo o escríbelo como te salga, varios a la vez, y
								Quipu lo anota por ti.
							</p>
						</div>
					</article>
					<article className="tile wide t-env reveal" style={d(".06s")}>
						<svg
							className="art draw"
							viewBox="0 0 240 150"
							preserveAspectRatio="xMaxYMid slice"
							fill="none"
							strokeWidth="9"
							strokeLinecap="round"
							aria-hidden="true"
						>
							<path d="M38 75 H92" stroke="var(--cord)" pathLength={1} />
							<path
								d="M92 75 C140 75 150 26 260 22"
								stroke="var(--needs)"
								pathLength={1}
								style={d(".35s")}
							/>
							<path
								d="M92 75 C140 75 160 75 260 75"
								stroke="var(--wants)"
								pathLength={1}
								style={d(".45s")}
							/>
							<path
								d="M92 75 C140 75 150 124 260 128"
								stroke="var(--savings)"
								pathLength={1}
								style={d(".55s")}
							/>
							<g className="knots">
								<ellipse cx="180" cy="34" rx="5.5" ry="8" fill="var(--needs)" />
								<ellipse cx="193" cy="30" rx="5.5" ry="8" fill="var(--needs)" />
								<ellipse cx="188" cy="75" rx="5.5" ry="8" fill="var(--wants)" />
								<ellipse cx="176" cy="115" rx="5.5" ry="8" fill="var(--savings)" />
								<ellipse cx="189" cy="119" rx="5.5" ry="8" fill="var(--savings)" />
								<ellipse cx="202" cy="122" rx="5.5" ry="8" fill="var(--savings)" />
								<circle cx="92" cy="75" r="10" fill="var(--cord)" />
							</g>
						</svg>
						<div className="txt">
							<h3>Quipu reparte</h3>
							<p>Tu dinero tiene un lugar: Necesidades, Gustos y Ahorro. Tú eliges el reparto.</p>
						</div>
					</article>
					<article className="tile wide t-num reveal" style={d(".1s")}>
						<svg
							className="art"
							viewBox="20 0 200 112"
							preserveAspectRatio="xMaxYMax meet"
							aria-hidden="true"
						>
							<path
								d="M120 22v-12M74 38l-8-9M166 38l8-9M50 76H38M190 76h12"
								stroke="var(--clay-ink)"
								strokeWidth="4"
								strokeLinecap="round"
								opacity=".4"
							/>
							<path d="M60 112a60 60 0 0 1 120 0" fill="var(--clay-ink)" opacity=".12" />
							<g className="coin">
								<circle cx="120" cy="92" r="36" fill="var(--clay-ink)" />
								<text
									x="120"
									y="101"
									textAnchor="middle"
									fontFamily="Inter,sans-serif"
									fontSize="26"
									fontWeight="600"
									fill="var(--clay)"
								>
									S/
								</text>
							</g>
						</svg>
						<div className="txt">
							<h3>Sabes tu número</h3>
							<p>
								Cada mañana ves cuánto puedes gastar hoy, hasta tu próximo pago. Tu ahorro ya está
								separado.
							</p>
						</div>
					</article>
					<article className="tile t-ask reveal" style={d(".14s")}>
						<div className="art">
							<span className="q">¿Cuánto gasté en taxi?</span>
							<span className="a num">
								<b>S/ 86.50</b>
								en taxi, este mes
							</span>
						</div>
						<div className="txt">
							<h3>Pregúntale a tu plata</h3>
							<p>
								Pregunta como hablas y Quipu responde con tus números. 3 al mes en Gratis, sin
								límite con Plus.
							</p>
						</div>
					</article>
					<article className="tile t-met reveal">
						<svg className="art" viewBox="4 8 56 44" fill="none" aria-hidden="true">
							<circle cx="24" cy="32" r="16" stroke="rgba(var(--t),.1)" strokeWidth="6" />
							<circle
								cx="24"
								cy="32"
								r="16"
								stroke="var(--savings)"
								strokeWidth="6"
								strokeLinecap="round"
								strokeDasharray="70 101"
								transform="rotate(-90 24 32)"
							/>
							<circle cx="48" cy="20" r="9" stroke="rgba(var(--t),.1)" strokeWidth="5" />
							<circle
								cx="48"
								cy="20"
								r="9"
								stroke="var(--savings)"
								strokeWidth="5"
								strokeLinecap="round"
								strokeDasharray="22 57"
								transform="rotate(-90 48 20)"
							/>
						</svg>
						<div className="txt">
							<h3>Metas de ahorro</h3>
							<p>Separa para lo que quieres lograr y mira cómo avanza con cada aporte.</p>
						</div>
					</article>
					<article className="tile t-reg reveal">
						<div className="art">
							<span className="chip">Tambo</span>
							<svg viewBox="0 0 30 16" width="30" height="16" fill="none" aria-hidden="true">
								<path
									d="M2 8h25M20 2l7 6-7 6"
									stroke="rgba(var(--t),.35)"
									strokeWidth="2.5"
									strokeLinecap="round"
									strokeLinejoin="round"
								/>
							</svg>
							<span className="chip">
								<i style={{ background: "var(--wants)" }} />
								Gustos
							</span>
						</div>
						<div className="txt">
							<h3>Reglas por comercio</h3>
							<p>
								Dile una vez dónde va lo del Tambo y Quipu lo recuerda. 2 reglas en Gratis, todas
								con Plus.
							</p>
						</div>
					</article>
					<article className="tile t-yap reveal" style={d(".1s")}>
						<svg className="art" viewBox="0 0 200 170" aria-hidden="true">
							<rect x="34" y="10" width="132" height="60" rx="18" fill="rgba(var(--t),.05)" />
							<rect x="18" y="26" width="164" height="70" rx="20" fill="rgba(var(--t),.08)" />
							<rect
								x="1"
								y="44"
								width="198"
								height="112"
								rx="24"
								fill="var(--ui)"
								stroke="rgba(var(--t),.16)"
								strokeWidth="1.5"
							/>
							<circle cx="36" cy="78" r="14" fill="var(--savings)" />
							<rect x="62" y="67" width="96" height="9" rx="4.5" fill="rgba(var(--t),.34)" />
							<rect x="62" y="83" width="62" height="9" rx="4.5" fill="rgba(var(--t),.16)" />
							<rect x="22" y="112" width="156" height="26" rx="13" fill="var(--clay)" />
						</svg>
						<div className="txt">
							<h3>
								Anota sin escribir <span className="plus">Plus</span>
							</h3>
							<p>
								Cuando te yapean o te plinean, Quipu lee el aviso y te propone el ingreso. Nada se
								guarda sin tu ok.
							</p>
						</div>
					</article>
					<article className="tile wide t-avi reveal" style={d(".06s")}>
						<svg
							className="art"
							viewBox="0 0 320 210"
							preserveAspectRatio="xMaxYMax slice"
							fill="none"
							strokeLinecap="round"
							aria-hidden="true"
						>
							<linearGradient id="avi-fade">
								<stop offset=".05" stopColor="var(--needs)" stopOpacity="0" />
								<stop offset="1" stopColor="var(--needs)" stopOpacity=".2" />
							</linearGradient>
							<path
								d="M52 62 C120 62 146 80 192 118 S280 166 340 168 V230 H52 Z"
								fill="url(#avi-fade)"
							/>
							<path
								d="M54 184 H340"
								stroke="rgba(var(--t),.24)"
								strokeWidth="3"
								strokeDasharray="2 9"
							/>
							<path
								d="M52 62 C120 62 146 80 192 118 S280 166 340 168"
								stroke="var(--needs)"
								strokeWidth="8"
							/>
							<circle cx="226" cy="82" r="24" fill="var(--clay)" />
							<path d="M226 70v15M226 94v1" stroke="var(--clay-ink)" strokeWidth="5.5" />
						</svg>
						<div className="txt">
							<h3>
								Avisos a tiempo <span className="plus">Plus</span>
							</h3>
							<p>
								Si a este ritmo no llegas a tu próximo pago, Quipu te avisa y te deja mover de
								Gustos a Necesidades.
							</p>
						</div>
					</article>
				</div>
			</div>
		</section>
	);
}
