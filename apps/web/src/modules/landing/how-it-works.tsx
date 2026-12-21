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
						<div className="stage">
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
								<div className="amt num" style={{ marginBottom: 10 }}>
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
							<div className="k">Paso 1</div>
							<h3>Lo dices</h3>
							<p>
								El sueldo, el mercado, ese taxi. Dilo o escríbelo como te salga, varios a la vez, y
								Quipu lo anota por ti.
							</p>
						</div>
					</article>
					<article className="tile t-env reveal" style={d(".06s")}>
						<div className="txt">
							<div className="k">Paso 2</div>
							<h3>Quipu reparte</h3>
							<p>Tu dinero tiene un lugar: Necesidades, Gustos y Ahorro. Tú eliges el reparto.</p>
						</div>
						<div className="stage">
							<svg className="illo draw" viewBox="0 0 240 150" aria-hidden="true">
								<path
									d="M10 75 C50 75 70 75 92 75"
									stroke="var(--cord)"
									strokeWidth="9"
									fill="none"
									strokeLinecap="round"
									pathLength={1}
								/>
								<path
									d="M92 75 C140 75 150 28 228 26"
									stroke="var(--needs)"
									strokeWidth="8"
									fill="none"
									strokeLinecap="round"
									pathLength={1}
									style={d(".35s")}
								/>
								<path
									d="M92 75 C140 75 160 75 228 75"
									stroke="var(--wants)"
									strokeWidth="8"
									fill="none"
									strokeLinecap="round"
									pathLength={1}
									style={d(".45s")}
								/>
								<path
									d="M92 75 C140 75 150 122 228 124"
									stroke="var(--savings)"
									strokeWidth="8"
									fill="none"
									strokeLinecap="round"
									pathLength={1}
									style={d(".55s")}
								/>
								<g className="knots">
									<ellipse cx="180" cy="31" rx="5" ry="7" fill="var(--needs)" />
									<ellipse cx="192" cy="29" rx="5" ry="7" fill="var(--needs)" />
									<ellipse cx="186" cy="75" rx="5" ry="7" fill="var(--wants)" />
									<ellipse cx="180" cy="119" rx="5" ry="7" fill="var(--savings)" />
									<ellipse cx="192" cy="121" rx="5" ry="7" fill="var(--savings)" />
									<ellipse cx="204" cy="122" rx="5" ry="7" fill="var(--savings)" />
									<circle cx="92" cy="75" r="9" fill="var(--cord)" />
								</g>
							</svg>
						</div>
					</article>
					<article className="tile t-num reveal" style={d(".1s")}>
						<div className="stage">
							<svg className="illo" viewBox="0 0 240 150" aria-hidden="true">
								<g
									className="rays"
									stroke="var(--clay)"
									strokeWidth="4"
									strokeLinecap="round"
									opacity=".55"
								>
									<path d="M120 22v-12M74 38l-8-9M166 38l8-9M50 76H38M190 76h12" />
								</g>
								<path d="M60 112a60 60 0 0 1 120 0" fill="rgba(var(--c),.16)" />
								<path
									d="M28 112h184"
									stroke="rgba(var(--t),.18)"
									strokeWidth="3"
									strokeLinecap="round"
								/>
								<g className="coin">
									<circle cx="120" cy="92" r="34" fill="var(--clay)" />
									<circle
										cx="120"
										cy="92"
										r="27"
										fill="none"
										stroke="var(--clay-ink)"
										strokeOpacity=".25"
										strokeWidth="2"
									/>
									<text
										x="120"
										y="101"
										textAnchor="middle"
										fontFamily="Inter,sans-serif"
										fontSize="25"
										fontWeight="600"
										fill="var(--clay-ink)"
									>
										S/
									</text>
								</g>
							</svg>
						</div>
						<div className="txt">
							<div className="k">Paso 3</div>
							<h3>Sabes tu número</h3>
							<p>
								Cada mañana ves cuánto puedes gastar hoy, hasta tu próximo pago. Tu ahorro ya está
								separado.
							</p>
						</div>
					</article>
					<article className="tile t-ask reveal" style={d(".14s")}>
						<div className="stage">
							<svg className="illo" viewBox="0 0 240 150" aria-hidden="true">
								<g className="q">
									<rect x="40" y="12" width="190" height="40" rx="18" fill="rgba(var(--t),.08)" />
									<circle cx="61" cy="32" r="11" fill="var(--clay)" />
									<path
										d="M61 26.5v6M57.5 31a3.5 3.5 0 0 0 7 0M61 34.5v2.5"
										stroke="var(--clay-ink)"
										strokeWidth="1.6"
										fill="none"
										strokeLinecap="round"
									/>
									<text
										x="79"
										y="36.5"
										fontFamily="Inter,sans-serif"
										fontSize="12"
										fill="var(--ink2)"
									>
										¿Cuánto gasté en taxi?
									</text>
								</g>
								<g className="a">
									<rect
										x="10"
										y="66"
										width="150"
										height="70"
										rx="18"
										fill="var(--ui)"
										stroke="rgba(var(--t),.14)"
										strokeWidth="1.5"
									/>
									<text
										x="28"
										y="102"
										fontFamily="Inter,sans-serif"
										fontSize="26"
										fontWeight="500"
										letterSpacing="-1"
										fill="var(--ink)"
									>
										S/ 86.50
									</text>
									<text
										x="28"
										y="122"
										fontFamily="Inter,sans-serif"
										fontSize="11"
										fill="var(--mut)"
									>
										en taxi, este mes
									</text>
								</g>
							</svg>
						</div>
						<div className="txt">
							<h3>Pregúntale a tu plata</h3>
							<p>
								Pregunta como hablas y Quipu responde con tus números. 3 al mes en Gratis, sin
								límite con Plus.
							</p>
						</div>
					</article>
					<article className="tile t-sm reveal">
						<svg className="ico" viewBox="0 0 64 64" aria-hidden="true">
							<circle
								cx="24"
								cy="32"
								r="16"
								fill="none"
								stroke="rgba(var(--t),.1)"
								strokeWidth="6"
							/>
							<circle
								cx="24"
								cy="32"
								r="16"
								fill="none"
								stroke="var(--savings)"
								strokeWidth="6"
								strokeLinecap="round"
								strokeDasharray="70 101"
								transform="rotate(-90 24 32)"
							/>
							<circle
								cx="48"
								cy="20"
								r="9"
								fill="none"
								stroke="rgba(var(--t),.1)"
								strokeWidth="5"
							/>
							<circle
								cx="48"
								cy="20"
								r="9"
								fill="none"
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
					<article className="tile t-sm reveal" style={d(".06s")}>
						<svg className="ico" viewBox="0 0 64 64" aria-hidden="true">
							<rect x="6" y="22" width="30" height="20" rx="10" fill="rgba(var(--t),.12)" />
							<path
								d="M40 32h10"
								stroke="rgba(var(--t),.35)"
								strokeWidth="3"
								strokeLinecap="round"
							/>
							<path
								d="M47 27l5 5-5 5"
								stroke="rgba(var(--t),.35)"
								strokeWidth="3"
								fill="none"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
							<circle cx="58" cy="32" r="5" fill="var(--wants)" />
							<circle cx="14" cy="32" r="3" fill="var(--wants)" />
						</svg>
						<div className="txt">
							<h3>Reglas por comercio</h3>
							<p>
								Dile una vez dónde va lo del Tambo y Quipu lo recuerda. 2 reglas en Gratis, todas
								con Plus.
							</p>
						</div>
					</article>
					<article className="tile t-sm reveal" style={d(".1s")}>
						<svg className="ico" viewBox="0 0 64 64" aria-hidden="true">
							<g fill="none" stroke="var(--needs)" strokeWidth="3" strokeLinecap="round">
								<path d="M20 42c0-10 5-18 12-18s12 8 12 18" />
								<path d="M26 46c0-12 2-16 6-16s6 6 6 16" />
								<path d="M32 36v14" />
								<path d="M14 36c1-14 8-22 18-22s17 8 18 22" opacity=".5" />
							</g>
						</svg>
						<div className="txt">
							<h3>Con tu huella</h3>
							<p>Quipu se bloquea con tu huella, tu rostro o el bloqueo de tu celular.</p>
						</div>
					</article>
					<article className="tile t-sm reveal">
						<svg className="ico" viewBox="0 0 64 64" aria-hidden="true">
							<rect
								x="8"
								y="14"
								width="48"
								height="36"
								rx="10"
								fill="rgba(var(--t),.08)"
								stroke="rgba(var(--t),.16)"
								strokeWidth="1.5"
							/>
							<circle cx="20" cy="27" r="5" fill="var(--savings)" />
							<rect x="30" y="23" width="18" height="4" rx="2" fill="rgba(var(--t),.3)" />
							<rect x="30" y="31" width="12" height="4" rx="2" fill="rgba(var(--t),.16)" />
							<rect x="16" y="40" width="32" height="4" rx="2" fill="var(--clay)" opacity=".8" />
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
					<article className="tile t-sm reveal" style={d(".06s")}>
						<svg className="ico" viewBox="0 0 64 64" aria-hidden="true">
							<path
								d="M8 20c10 0 14 4 22 10s14 14 26 14"
								stroke="var(--needs)"
								strokeWidth="4"
								fill="none"
								strokeLinecap="round"
							/>
							<path
								d="M8 48h48"
								stroke="rgba(var(--t),.18)"
								strokeWidth="3"
								strokeLinecap="round"
								strokeDasharray="2 6"
							/>
							<circle cx="50" cy="16" r="9" fill="var(--clay)" />
							<path
								d="M50 11v6M50 20.5v.5"
								stroke="var(--clay-ink)"
								strokeWidth="2.4"
								strokeLinecap="round"
							/>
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
					<article className="tile t-sm reveal" style={d(".1s")}>
						<svg className="ico" viewBox="0 0 64 64" aria-hidden="true">
							<rect x="10" y="38" width="44" height="14" rx="5" fill="rgba(var(--t),.1)" />
							<path d="M32 10v24" stroke="var(--savings)" strokeWidth="4" strokeLinecap="round" />
							<path
								d="M22 25l10 10 10-10"
								stroke="var(--savings)"
								strokeWidth="4"
								fill="none"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
						</svg>
						<div className="txt">
							<h3>Tus datos son tuyos</h3>
							<p>Descarga todos tus movimientos en CSV cuando quieras.</p>
						</div>
					</article>
				</div>
			</div>
		</section>
	);
}
