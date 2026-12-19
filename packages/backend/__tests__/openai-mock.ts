// What `@ai-sdk/openai` gives in every test (see vitest.setup.ts): no test reaches the network.
import { MockEmbeddingModelV4, MockLanguageModelV4 } from "ai/test";

const DIMENSIONS = 1536;

/** The same text gives the same vector, and a different text one that has nothing to do with it. */
export function vectorOf(text: string) {
	let hash = 0;
	for (const char of text) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % DIMENSIONS;
	return Array.from({ length: DIMENSIONS }, (_, index) => (index === hash ? 1 : 0));
}

export const languageModel = new MockLanguageModelV4();
export const embeddingModel = new MockEmbeddingModelV4();

/** The model answers `text` as it is, even when it is not what the schema asks for. */
export function modelSays(text: string) {
	languageModel.doGenerate = async (options) => {
		languageModel.doGenerateCalls.push(options);
		return {
			content: [{ type: "text", text }],
			finishReason: { unified: "stop", raw: undefined },
			usage: {
				inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
				outputTokens: { total: 1, text: 1, reasoning: 0 },
			},
			warnings: [],
		};
	};
}

type Found = { type: string; amount: number | null; note: string; envelopeSaid?: boolean };

/** What the model reads in a phrase that notes movements. The envelope is not said unless told. */
export function modelFinds(...movements: Found[]) {
	modelSays(
		JSON.stringify({
			movements: movements.map((movement) => ({ envelopeSaid: false, ...movement })),
			question: null,
			rule: null,
		}),
	);
}

type DayRef = { day: number | null; month: number | null; year: number | null } | null;
type Question = {
	metric: "spent" | "income" | "saved" | "left" | "unsupported";
	envelope: "needs" | "wants" | null;
	concepts: string[] | null;
	period: string;
	from: DayRef;
	to: DayRef;
	singular: string;
	plural: string;
};

/** The phrase asks instead of noting. Unless told, «¿cuánto gasté?» in all, without a time. */
export function modelAsks(question: Partial<Question> = {}) {
	modelSays(
		JSON.stringify({
			movements: [],
			question: {
				metric: "spent",
				envelope: null,
				concepts: null,
				period: "unsaid",
				from: null,
				to: null,
				singular: "gasto",
				plural: "gastos",
				...question,
			},
			rule: null,
		}),
	);
}

/** The phrase says a rule: «Yape a doña Rosa siempre es mercado». */
export function modelSaysRule(rule: {
	match: string;
	note: string | null;
	envelope: "needs" | "wants";
}) {
	modelSays(JSON.stringify({ movements: [], question: null, rule }));
}

/** A plain Error is not retried by the AI SDK, so the failure is immediate under the fake clock. */
export function embeddingsFail() {
	embeddingModel.doEmbed = async () => {
		throw new Error("OpenAI is down");
	};
}

export function resetOpenAI() {
	languageModel.doGenerateCalls.length = 0;
	embeddingModel.doEmbedCalls.length = 0;
	languageModel.doGenerate = async () => {
		throw new Error("This test did not say what the model answers");
	};
	embeddingModel.doEmbed = async (options) => {
		embeddingModel.doEmbedCalls.push(options);
		return { embeddings: options.values.map(vectorOf), warnings: [] };
	};
}

export const openai = Object.assign(() => languageModel, { embedding: () => embeddingModel });
