import { expect, test } from "vitest";
import { otpEmail } from "../convex/emails/otp";

test("each code email has its subject, the code in html and text, and the escaped address", () => {
	const mail = otpEmail({ otp: "616029", email: "a&b<c>@x.com" });

	expect(mail.subject).toBe("Tu código de Quipu");

	expect(mail.html).toContain("616029");
	expect(mail.text).toContain("616029");
	expect(mail.html).toContain("a&amp;b&lt;c&gt;@x.com");
	expect(mail.html).not.toContain("a&b<c>@x.com");
});
