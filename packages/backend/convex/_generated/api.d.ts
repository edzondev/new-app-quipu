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
import type * as claims from "../claims.js";
import type * as clientErrors from "../clientErrors.js";
import type * as crons from "../crons.js";
import type * as cycles from "../cycles.js";
import type * as emails_claim from "../emails/claim.js";
import type * as emails_layout from "../emails/layout.js";
import type * as emails_otp from "../emails/otp.js";
import type * as embeddings from "../embeddings.js";
import type * as goals from "../goals.js";
import type * as http from "../http.js";
import type * as interpreter from "../interpreter.js";
import type * as model_plus from "../model/plus.js";
import type * as model_polarEvents from "../model/polarEvents.js";
import type * as model_polarWebhook from "../model/polarWebhook.js";
import type * as model_revenueCat from "../model/revenueCat.js";
import type * as plus from "../plus.js";
import type * as polar from "../polar.js";
import type * as profiles from "../profiles.js";
import type * as rateLimits from "../rateLimits.js";
import type * as rules from "../rules.js";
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
  claims: typeof claims;
  clientErrors: typeof clientErrors;
  crons: typeof crons;
  cycles: typeof cycles;
  "emails/claim": typeof emails_claim;
  "emails/layout": typeof emails_layout;
  "emails/otp": typeof emails_otp;
  embeddings: typeof embeddings;
  goals: typeof goals;
  http: typeof http;
  interpreter: typeof interpreter;
  "model/plus": typeof model_plus;
  "model/polarEvents": typeof model_polarEvents;
  "model/polarWebhook": typeof model_polarWebhook;
  "model/revenueCat": typeof model_revenueCat;
  plus: typeof plus;
  polar: typeof polar;
  profiles: typeof profiles;
  rateLimits: typeof rateLimits;
  rules: typeof rules;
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
