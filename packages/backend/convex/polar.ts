import { Polar } from "@convex-dev/polar";
import { components } from "./_generated/api";
import { env, internalAction } from "./_generated/server";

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
