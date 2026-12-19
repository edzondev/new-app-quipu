/** «Doña Rosa», «dona rosa» and «DOÑA ROSA!» say the same: what a rule compares. */
export function ruleKey(text: string) {
	return text
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();
}

/**
 * The rule whose words are all, whole, in the concept. The longest wins: «Yape a doña Rosa» before
 * «Yape». «Tambo» is not in «Tambopata».
 */
export function ruleFor<Rule extends { key: string }>(
	concept: string,
	rules: readonly Rule[],
): Rule | undefined {
	const words = ` ${ruleKey(concept)} `;
	let found: Rule | undefined;
	for (const rule of rules) {
		if (!rule.key || !words.includes(` ${rule.key} `)) continue;
		if (!found || rule.key.length > found.key.length) found = rule;
	}
	return found;
}
