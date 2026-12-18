import { Polar } from "@convex-dev/polar";
import { errors } from "@polar-sh/sdk/2026-10";
import { deleteCustomers } from "@polar-sh/sdk/2026-10/services/customers";
import { components } from "./_generated/api";
import { type ActionCtx, env, internalAction } from "./_generated/server";

// The component pins the Polar API to 2026-10; polar.polar is its client.
const polar = new Polar(components.polar, {
	getUserInfo: () => {
		throw new Error("Polar client helpers are disabled");
	},
	organizationToken: env.POLAR_ORGANIZATION_TOKEN,
	server: env.POLAR_SERVER,
});

/** Pulls the products from Polar into the component. The webhook schedules it on product.* events. */
export const syncProducts = internalAction({
	args: {},
	handler: (ctx) => polar.syncProducts(ctx),
});

/**
 * Deletes the person's Polar customer, which cancels their subscriptions at once and, with
 * anonymize, wipes their personal data there. Already gone in Polar counts as done.
 */
export async function deletePolarCustomer(ctx: ActionCtx, userId: string) {
	const customer = await polar.getCustomerByUserId(ctx, userId);
	if (!customer) return;
	try {
		await deleteCustomers(polar.polar)(customer.id, { anonymize: true });
	} catch (error) {
		if (!(error instanceof errors.ResourceNotFound)) throw error;
	}
}
