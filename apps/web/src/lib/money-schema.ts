import { hasTooManyDecimals, TOO_MANY_DECIMALS, toCents } from "@quipu/backend/shared/budget";
import * as z from "zod/mini";

export const positiveMoney = (message: string) =>
	z.string().check(
		z.refine((value) => !hasTooManyDecimals(value), { error: TOO_MANY_DECIMALS, abort: true }),
		z.refine((value) => toCents(value) > 0, message),
	);
