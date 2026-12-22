import { api } from "@quipu/backend/convex/_generated/api";
import {
	CLAIM_KINDS,
	CLAIM_MAX,
	DEADLINE_NOTE,
	OTHER_WAYS_NOTE,
} from "@quipu/backend/shared/claim";
import { PROVIDER } from "@quipu/backend/shared/legal";
import { cn } from "cn";
import { ConvexHttpClient } from "convex/browser";
import type { FunctionArgs, FunctionReturnType } from "convex/server";
import { Check } from "lucide-react";
import { type ReactNode, useState } from "react";
import * as z from "zod/mini";
import { ChoiceChips } from "#/components/choice-chips";
import { FieldError } from "#/components/field-error";
import { QuipuHeader } from "#/components/quipu-header";
import { ThemeToggle } from "#/components/theme-toggle";
import { Button } from "#/components/ui/button";
import { Field, FieldControl, FieldDescription, FieldLabel } from "#/components/ui/field";
import { Input, type InputProps } from "#/components/ui/input";
import { useLimaDate } from "#/hooks/use-lima-date";
import { useSingleMutation } from "#/hooks/use-single-mutation";
import { monthName } from "#/lib/dates";
import { readError } from "#/lib/read-error";
import { authButton, authInput } from "#/modules/auth/styles";
import { claimSchema, type ClaimValues, toClaim } from "./schema";

type Claim = FunctionArgs<typeof api.claims.file>;
type Sheet = FunctionReturnType<typeof api.claims.file>;
type TextName = Exclude<keyof ClaimValues, "replyBy" | "isMinor" | "service" | "kind">;

const title = "mb-3 text-3xl leading-tight font-medium tracking-[-0.02em]";
const heading = "mt-10 text-xl leading-snug font-medium tracking-[-0.01em]";
const label = "text-[13px] font-semibold sm:text-[13px]";
const link = "font-semibold text-primary underline underline-offset-3";
const pair = "mt-5 grid gap-5 sm:grid-cols-2 sm:gap-x-4";

const NO_GUARDIAN = { guardianName: "", guardianAddress: "", guardianPhone: "", guardianEmail: "" };

const EMPTY: ClaimValues = {
	name: "",
	document: "",
	phone: "",
	replyBy: "email",
	email: "",
	address: "",
	isMinor: false,
	...NO_GUARDIAN,
	service: "free",
	amount: "",
	kind: "reclamo",
	detail: "",
	request: "",
};

/** The Libro de Reclamaciones, for anyone, with or without an account. */
export function ClaimPage() {
	const file = useSingleMutation({
		// Over HTTP: the app's own client does not connect until someone signs in.
		mutationFn: (claim: Claim) =>
			new ConvexHttpClient(import.meta.env.VITE_CONVEX_URL).mutation(api.claims.file, claim),
		onSuccess: () => window.scrollTo(0, 0),
	});
	return (
		<div className="min-h-svh bg-background text-foreground">
			<div className="print:hidden">
				<QuipuHeader>
					<ThemeToggle />
				</QuipuHeader>
			</div>
			<main className="mx-auto max-w-2xl px-5 pb-20 text-[15px] leading-relaxed sm:px-6 print:pb-0">
				{file.data && file.variables ? (
					<Sent claim={file.variables} sheet={file.data} />
				) : (
					<ClaimForm
						onSend={file.mutate}
						sending={file.isPending}
						error={file.isError ? readError(file.error) : undefined}
					/>
				)}
			</main>
		</div>
	);
}

type TextFieldProps = Pick<
	InputProps,
	"type" | "inputMode" | "autoComplete" | "placeholder" | "maxLength" | "className"
> & {
	name: string;
	label: string;
	value: string;
	onChange: (value: string) => void;
	error?: string;
	optional?: boolean;
	hint?: string;
	/** With it, a box of several lines. */
	rows?: number;
	prefix?: string;
};

function TextField({
	name,
	label: text,
	onChange,
	error,
	optional,
	hint,
	rows,
	prefix,
	className,
	...input
}: TextFieldProps) {
	return (
		<Field name={name} invalid={Boolean(error)} className={className}>
			<FieldLabel className={label}>
				<span>
					{text}
					{optional ? <span className="font-normal text-muted-foreground"> (opcional)</span> : null}
				</span>
			</FieldLabel>
			{rows ? (
				<FieldControl
					{...input}
					onValueChange={onChange}
					render={<textarea rows={rows} />}
					className="block w-full resize-y rounded-xl border border-input bg-background px-4 py-3.5 text-base leading-normal ring-ring/24 outline-none focus-visible:border-ring focus-visible:ring-[3px] dark:bg-input/32"
				/>
			) : (
				<span className="relative block w-full">
					<Input
						{...input}
						onValueChange={onChange}
						className={cn(authInput, prefix && "[&_[data-slot=input]]:pl-11")}
					/>
					{prefix ? (
						<span
							aria-hidden="true"
							className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-base text-muted-foreground"
						>
							{prefix}
						</span>
					) : null}
				</span>
			)}
			{hint ? (
				<FieldDescription className="text-[13px] leading-normal">{hint}</FieldDescription>
			) : null}
			<FieldError>{error}</FieldError>
		</Field>
	);
}

/** The chips of the app, with their question above. */
function Choice({ question, children }: { question: string; children: ReactNode }) {
	return (
		<div className="mt-6 [&_label]:px-4.5">
			<p aria-hidden="true" className="mb-2 text-[13px] leading-normal font-semibold">
				{question}
			</p>
			{children}
		</div>
	);
}

function ClaimForm({
	onSend,
	sending,
	error,
}: {
	onSend: (claim: Claim) => void;
	sending: boolean;
	error?: string;
}) {
	const today = useLimaDate();
	const [values, setValues] = useState(EMPTY);
	const [tried, setTried] = useState(false);
	const checked = claimSchema.safeParse(values);
	const errors = tried && !checked.success ? z.flattenError(checked.error).fieldErrors : {};

	const change = (next: Partial<ClaimValues>) => setValues((now) => ({ ...now, ...next }));
	const text = (name: TextName) => ({
		name,
		value: values[name],
		onChange: (value: string) => change({ [name]: value }),
		error: errors[name]?.[0],
	});
	const byLetter = values.replyBy === "letter";

	const email = (
		<TextField
			key="email"
			{...text("email")}
			type="email"
			label="Correo electrónico"
			optional={byLetter}
			autoComplete="email"
			placeholder="tu@correo.com"
			maxLength={CLAIM_MAX.email}
			hint={
				byLetter
					? "Para enviarte la copia de tu hoja."
					: "Aquí te llegan la copia de tu hoja y nuestra respuesta."
			}
		/>
	);
	const address = (
		<TextField
			key="address"
			{...text("address")}
			label="Domicilio"
			optional={!byLetter}
			autoComplete="street-address"
			maxLength={CLAIM_MAX.address}
			hint={byLetter ? "Aquí te llega nuestra respuesta." : undefined}
		/>
	);

	return (
		<form
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				setTried(true);
				if (checked.success) {
					onSend(toClaim(values));
					return;
				}
				// The first mistake can be far above the button: go to it.
				const wrong = new Set(checked.error.issues.map((issue) => issue.path[0]));
				const first = Object.keys(values).find((name) => wrong.has(name));
				const field = first && event.currentTarget.elements.namedItem(first);
				if (field instanceof HTMLElement) field.focus();
			}}
		>
			<h1 className={title}>Libro de Reclamaciones</h1>
			<p>
				Conforme a lo establecido en el Código de Protección y Defensa del Consumidor, Quipu cuenta
				con un Libro de Reclamaciones virtual a tu disposición.
			</p>
			<p className="mt-2.5 mb-6">
				¿Solo tienes una duda? Escríbenos a{" "}
				<a href={`mailto:${PROVIDER.email}`} className={link}>
					{PROVIDER.email}
				</a>
				.
			</p>
			<dl className="grid gap-x-6 gap-y-3.5 rounded-2xl bg-muted px-5 py-4.5 sm:grid-cols-[3fr_2fr]">
				<Fact label="Proveedor" value={PROVIDER.name} />
				<Fact label="RUC" value={PROVIDER.ruc} />
				<Fact label="Domicilio" value={PROVIDER.address} />
				<Fact
					label="Fecha"
					value={`${Number(today.slice(8))} de ${monthName(today)} de ${today.slice(0, 4)}`}
				/>
			</dl>

			<h2 className={heading}>1. Identificación del consumidor reclamante</h2>
			<div className={pair}>
				<TextField
					className="sm:col-span-2"
					{...text("name")}
					label="Nombre completo"
					autoComplete="name"
					maxLength={CLAIM_MAX.name}
				/>
				<TextField
					{...text("document")}
					label="DNI o CE"
					autoComplete="off"
					maxLength={CLAIM_MAX.document}
				/>
				<TextField
					{...text("phone")}
					type="tel"
					label="Teléfono"
					optional
					autoComplete="tel"
					maxLength={CLAIM_MAX.phone}
				/>
			</div>
			<Choice question="¿Cómo quieres recibir la respuesta?">
				<ChoiceChips
					label="¿Cómo quieres recibir la respuesta?"
					options={[
						{ value: "email", label: "Por correo electrónico" },
						{ value: "letter", label: "Por carta" },
					]}
					value={values.replyBy}
					onChange={(replyBy) => change({ replyBy })}
				/>
			</Choice>
			<div className="mt-5 flex flex-col gap-5">
				{byLetter ? [address, email] : [email, address]}
			</div>
			<label className="mt-5 flex min-h-11 cursor-pointer items-center gap-3">
				<span className="relative flex size-6 shrink-0">
					<input
						type="checkbox"
						checked={values.isMinor}
						onChange={(event) => change({ isMinor: event.target.checked, ...NO_GUARDIAN })}
						className="peer size-6 cursor-pointer appearance-none rounded-[7px] border-2 border-muted-foreground outline-none checked:border-primary checked:bg-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
					/>
					<Check
						aria-hidden="true"
						strokeWidth={2.75}
						className="pointer-events-none absolute inset-1 size-4 text-primary-foreground opacity-0 peer-checked:opacity-100"
					/>
				</span>
				Soy menor de edad
			</label>
			{values.isMinor ? (
				<div
					role="group"
					aria-labelledby="guardian"
					className="mt-3 rounded-2xl bg-muted px-5 pt-4.5 pb-5.5"
				>
					<p id="guardian" className="font-semibold">
						Datos de tu padre, madre o representante
					</p>
					<div className={pair}>
						<TextField
							className="sm:col-span-2"
							{...text("guardianName")}
							label="Nombre completo"
							maxLength={CLAIM_MAX.name}
						/>
						<TextField
							className="sm:col-span-2"
							{...text("guardianAddress")}
							label="Domicilio"
							optional
							maxLength={CLAIM_MAX.address}
						/>
						<TextField
							{...text("guardianPhone")}
							type="tel"
							label="Teléfono"
							optional
							maxLength={CLAIM_MAX.phone}
						/>
						<TextField
							{...text("guardianEmail")}
							type="email"
							label="Correo electrónico"
							optional
							maxLength={CLAIM_MAX.email}
						/>
					</div>
				</div>
			) : null}

			<h2 className={heading}>2. Identificación del bien contratado</h2>
			<Choice question="¿Qué servicio tienes?">
				<ChoiceChips
					label="¿Qué servicio tienes?"
					options={[
						{ value: "free", label: "Quipu Gratis" },
						{ value: "plus", label: "Quipu Plus" },
					]}
					value={values.service}
					onChange={(service) => change({ service, amount: "" })}
				/>
			</Choice>
			{values.service === "plus" ? (
				<TextField
					className="mt-5"
					{...text("amount")}
					label="Monto reclamado"
					optional
					prefix="S/"
					inputMode="decimal"
					autoComplete="off"
				/>
			) : null}

			<h2 className={heading}>3. Detalle de la reclamación y pedido del consumidor</h2>
			<fieldset className="mt-5 flex min-w-0 flex-col gap-2.5">
				<legend className="mb-2 text-[13px] leading-normal font-semibold">
					¿Es un reclamo o una queja?
				</legend>
				{(["reclamo", "queja"] as const).map((kind) => (
					<label
						key={kind}
						className="flex cursor-pointer items-start gap-3.5 rounded-xl p-4 inset-ring inset-ring-input has-checked:inset-ring-[1.5px] has-checked:inset-ring-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
					>
						<input
							type="radio"
							name="kind"
							checked={values.kind === kind}
							onChange={() => change({ kind })}
							className="size-5.5 shrink-0 cursor-pointer appearance-none rounded-full border-2 border-muted-foreground outline-none checked:border-7 checked:border-primary"
						/>
						<span className="leading-snug font-semibold">
							{CLAIM_KINDS[kind].label}
							<span className="mt-0.5 block text-[13px] font-normal text-muted-foreground">
								{CLAIM_KINDS[kind].meaning}
							</span>
						</span>
					</label>
				))}
			</fieldset>
			<div className="mt-5 flex flex-col gap-5">
				<TextField
					{...text("detail")}
					label="Detalle"
					rows={5}
					maxLength={CLAIM_MAX.detail}
					hint="Cuéntanos qué pasó."
				/>
				<TextField
					{...text("request")}
					label="Pedido"
					optional
					rows={3}
					maxLength={CLAIM_MAX.request}
					hint="Qué solicitas."
				/>
			</div>

			<div className="mt-8 flex flex-col gap-2.5 border-t pt-5 text-[13px] leading-normal text-muted-foreground">
				<p>{OTHER_WAYS_NOTE}</p>
				<p>{DEADLINE_NOTE}</p>
				<p>
					Usamos estos datos para atender tu reclamo o queja, según nuestra{" "}
					<a href="/privacidad" target="_blank" rel="noopener noreferrer" className={link}>
						Política de Privacidad
					</a>
					.
				</p>
			</div>
			<FieldError>{error}</FieldError>
			<Button
				type="submit"
				size="xl"
				className={cn(authButton, "mt-6")}
				disabled={sending}
				loading={sending}
			>
				Enviar
			</Button>
		</form>
	);
}

function Fact({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
	return (
		<div className={cn("min-w-0", wide && "sm:col-span-2")}>
			<dt className="text-xs leading-snug text-muted-foreground">{label}</dt>
			<dd className="mt-0.5 text-sm leading-normal wrap-anywhere whitespace-pre-line">{value}</dd>
		</div>
	);
}

function Sent({ claim, sheet }: { claim: Claim; sheet: Sheet }) {
	const where = claim.replyBy === "letter" ? "por carta a tu domicilio" : "ahí";
	return (
		<>
			<div className="mb-7 print:hidden">
				<h1 className={title}>Recibimos tu {claim.kind}</h1>
				<p>
					{claim.email ? (
						<>
							Enviamos una copia a <strong className="font-semibold">{claim.email}</strong>.{" "}
						</>
					) : null}
					Te responderemos {where} en un plazo no mayor a 15 días hábiles.
				</p>
				<div className="mt-5 flex flex-wrap gap-2">
					<Button
						className="h-11 rounded-full px-5 text-sm font-semibold sm:h-11"
						onClick={() => window.print()}
					>
						Imprimir
					</Button>
					<Button
						variant="outline"
						className="h-11 rounded-full px-5 text-sm font-semibold sm:h-11"
						render={<a href="/">Volver a Quipu</a>}
					/>
				</div>
			</div>
			<article
				aria-label="Hoja de reclamación"
				className="rounded-[20px] border bg-popover px-5 py-6 sm:px-7 print:border-0 print:p-0 print:text-black print:**:text-black"
			>
				<div className="flex flex-wrap justify-between gap-x-6 gap-y-1 pb-5 print:pb-3">
					<div>
						<p className="text-[13px] text-muted-foreground">Libro de Reclamaciones</p>
						<h2 className="mt-0.5 text-lg leading-snug font-semibold">Hoja de reclamación</h2>
					</div>
					<div className="tabular-nums">
						<p className="text-lg leading-snug font-semibold">N.º {sheet.number}</p>
						<p className="mt-0.5 text-[13px] text-muted-foreground">{sheet.date}</p>
					</div>
				</div>
				{sheet.sections.map((section) => (
					<section
						key={section.title}
						className="border-t py-5 print:break-inside-avoid print:py-3"
					>
						<h3 className="mb-3.5 text-sm font-semibold">{section.title}</h3>
						<dl className="grid gap-x-6 gap-y-3.5 sm:grid-cols-[11fr_9fr]">
							{section.rows.map((row) => (
								<Fact key={row.label} {...row} wide={row.value.length > 40} />
							))}
						</dl>
					</section>
				))}
				<div className="flex flex-col gap-2 border-t pt-5 text-xs leading-normal text-muted-foreground">
					{Object.values(CLAIM_KINDS).map((kind) => (
						<p key={kind.label}>
							{kind.label}: {kind.meaning}
						</p>
					))}
					<p>{OTHER_WAYS_NOTE}</p>
					<p>{DEADLINE_NOTE}</p>
					<p className="mt-1 text-foreground">Destinatario: consumidor</p>
				</div>
			</article>
		</>
	);
}
