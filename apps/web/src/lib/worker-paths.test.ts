import assert from "node:assert/strict";
import { test } from "node:test";
import { shouldRunAppWorker } from "./worker-paths.ts";

test("known pages and auth endpoints still reach the app Worker", () => {
	assert.equal(shouldRunAppWorker("/"), true);
	assert.equal(shouldRunAppWorker("/home"), true);
	assert.equal(shouldRunAppWorker("/home/"), true);
	assert.equal(shouldRunAppWorker("/sign-in"), true);
	assert.equal(shouldRunAppWorker("/api/auth/get-session"), true);
	assert.equal(shouldRunAppWorker("/_serverFn/abc"), true);
});

test("bot scans and unknown paths skip TanStack", () => {
	assert.equal(shouldRunAppWorker("/.env"), false);
	assert.equal(shouldRunAppWorker("/wp-admin"), false);
	assert.equal(shouldRunAppWorker("/.git/config"), false);
	assert.equal(shouldRunAppWorker("/xmlrpc.php"), false);
	assert.equal(shouldRunAppWorker("/vendor/phpunit"), false);
});
