/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as accountDeletion from "../accountDeletion.js";
import type * as auth from "../auth.js";
import type * as balances from "../balances.js";
import type * as cycles from "../cycles.js";
import type * as emails_otp from "../emails/otp.js";
import type * as goals from "../goals.js";
import type * as http from "../http.js";
import type * as model_budget from "../model/budget.js";
import type * as model_cycles from "../model/cycles.js";
import type * as model_input from "../model/input.js";
import type * as model_plus from "../model/plus.js";
import type * as model_polarEvents from "../model/polarEvents.js";
import type * as model_polarWebhook from "../model/polarWebhook.js";
import type * as polar from "../polar.js";
import type * as profiles from "../profiles.js";
import type * as rateLimits from "../rateLimits.js";
import type * as transactions from "../transactions.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  accountDeletion: typeof accountDeletion;
  auth: typeof auth;
  balances: typeof balances;
  cycles: typeof cycles;
  "emails/otp": typeof emails_otp;
  goals: typeof goals;
  http: typeof http;
  "model/budget": typeof model_budget;
  "model/cycles": typeof model_cycles;
  "model/input": typeof model_input;
  "model/plus": typeof model_plus;
  "model/polarEvents": typeof model_polarEvents;
  "model/polarWebhook": typeof model_polarWebhook;
  polar: typeof polar;
  profiles: typeof profiles;
  rateLimits: typeof rateLimits;
  transactions: typeof transactions;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("../betterAuth/_generated/component.js").ComponentApi<"betterAuth">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
  resend: import("@convex-dev/resend/_generated/component.js").ComponentApi<"resend">;
  polar: import("@convex-dev/polar/_generated/component.js").ComponentApi<"polar">;
};
