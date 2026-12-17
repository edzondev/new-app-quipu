import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { formatCents } from "@quipu/backend/shared/budget";
import { formatDaysLeft } from "@quipu/backend/shared/dates";
import { useQuery } from "@tanstack/react-query";
import { ReloadError } from "#/components/reload-error";
import { useEnsureOpenCycle } from "#/hooks/use-ensure-open-cycle";
import { useLimaDate } from "#/hooks/use-lima-date";
import { EnvelopeCards } from "./envelope-cards";
import { RECENT_COUNT, RecentMovements } from "./recent-movements";
export function HomePage() {
	const profile = useQuery(convexQuery(api.profiles.myProfile, {}));
	const today = useLimaDate();
	const open = useEnsureOpenCycle(today);
	const home = useQuery(convexQuery(api.balances.getHome, open.isSuccess ? { today } : "skip"));
	const recent = useQuery(
		convexQuery(api.transactions.list, open.isSuccess ? { today, limit: RECENT_COUNT } : "skip"),
	);
	if (open.isError || home.isError || recent.isError)
		return <ReloadError message="No pudimos cargar tu inicio." />;
	if (!home.data) return null;
	return (
		<div className="mx-auto max-w-2xl space-y-10">
			<header>
				<h1 className="font-heading text-3xl">Hola, {profile.data?.name.split(" ")[0]}</h1>
				<p className="mt-5">Puedes gastar hoy</p>
				<p className="font-heading text-5xl">S/ {formatCents(home.data.leftCents)}</p>
				<p className="text-muted-foreground">{formatDaysLeft(home.data.daysLeft)}</p>
			</header>
			<EnvelopeCards home={home.data} />
			<RecentMovements today={today} rows={recent.data?.rows ?? []} />
		</div>
	);
}
