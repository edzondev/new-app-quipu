import { httpRouter } from "convex/server";
import { components, internal } from "./_generated/api";
import { env, httpAction } from "./_generated/server";
import { authComponent, createAuth } from "./auth";
import { isOlderThanStored, parseEvent } from "./model/polarEvents";
import { verifyWebhook } from "./model/polarWebhook";
import { parseRevenueCatEvent, verifyAuthorization } from "./model/revenueCat";

const http = httpRouter();
authComponent.registerRoutes(http, createAuth);

// Polar webhook. The component's own registerRoutes checks the old signature scheme, so
// we verify (Standard Webhooks) and hand the verified event to the component ourselves.
// Retries and out-of-order events are safe: the component upserts by id and skips stale ones.
// We skip them first too: the component compares the text of modifiedAt, and a row stored
// before sortableTime existed may be in another format.
// Anything we cannot use is logged and still answered 202: a 4xx makes Polar retry and,
// after enough failures, disable the endpoint.
http.route({
	path: "/polar/events",
	method: "POST",
	handler: httpAction(async (ctx, request) => {
		const body = await request.text();
		if (!(await verifyWebhook(env.POLAR_WEBHOOK_SECRET, request.headers, body, Date.now()))) {
			return new Response("Forbidden", { status: 403 });
		}
		const webhookId = request.headers.get("webhook-id");
		const event = parseEvent(body);
		if (event.kind === "subscription") {
			const { subscription, userId } = event;
			const stored = await ctx.runQuery(components.polar.lib.getSubscription, {
				id: subscription.id,
			});
			if (stored && isOlderThanStored(subscription.modifiedAt, stored.modifiedAt)) {
				return new Response("Accepted", { status: 202 });
			}
			if (userId) {
				// The component keeps the first customer linked to a person: say so if Polar now names another.
				const linked = await ctx.runQuery(components.polar.lib.getCustomerByUserId, { userId });
				if (linked && linked.id !== subscription.customerId) {
					console.error(
						`Polar ${webhookId}: user ${userId} is linked to customer ${linked.id}, the event names ${subscription.customerId}`,
					);
				}
				await ctx.runMutation(components.polar.lib.insertCustomer, {
					id: subscription.customerId,
					userId,
				});
			} else {
				console.warn(`Polar ${webhookId}: customer ${subscription.customerId} has no userId`);
			}
			await ctx.runMutation(components.polar.lib.updateSubscription, { subscription });
		} else if (event.kind === "product") {
			await ctx.scheduler.runAfter(0, internal.polar.syncProducts, {});
		} else if (event.kind === "unreadable") {
			console.error(`Polar ${webhookId}: unreadable event, ${event.reason}`);
		}
		return new Response("Accepted", { status: 202 });
	}),
});

// RevenueCat webhook: Quipu Plus bought in Google Play. Only a 200 counts as delivered, so
// anything that cannot be used is logged and still answered 200, or RevenueCat retries it.
http.route({
	path: "/revenuecat/events",
	method: "POST",
	handler: httpAction(async (ctx, request) => {
		const authorization = request.headers.get("authorization");
		if (!(await verifyAuthorization(env.REVENUECAT_WEBHOOK_SECRET, authorization))) {
			return new Response("Unauthorized", { status: 401 });
		}
		const event = parseRevenueCatEvent(await request.text());
		if (event.kind === "row") await ctx.runMutation(internal.plus.recordPlay, event.row);
		else if (event.kind === "transfer") {
			const { from, to, eventAt } = event;
			await ctx.runMutation(internal.plus.transferPlay, { from, to, eventAt });
		} else console.warn(`RevenueCat: ${event.reason}`);
		return new Response("OK", { status: 200 });
	}),
});

export default http;
