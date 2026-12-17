const moneyFormat = new Intl.NumberFormat("en-US", {
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

export function formatCents(cents: number): string {
	return moneyFormat.format(cents / 100);
}

const limaDateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" });

export function getLimaDate(now = new Date()): string {
	return limaDateFormat.format(now);
}
