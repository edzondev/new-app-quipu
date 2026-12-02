import type { api } from "@quipu/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

/** The two spaces: Personal and Nuestro espacio. The same ids the backend uses. */
export type Space = "personal" | "household";

/** Nuestro espacio as `household.get` returns it, once it exists. */
export type Household = NonNullable<FunctionReturnType<typeof api.household.get>>;
