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

type Answer = { type: string; amount: number | null; note: string };

export function modelFinds(...movements: Answer[]) {
	modelSays(JSON.stringify({ movements, question: null }));
}

type Question = {
	answerable: boolean;
	concepts: string[] | null;
	singular: string;
	plural: string;
};

/** The phrase asks instead of noting: «¿cuánto gasté en taxi?». */
export function modelAsks(question: Question) {
	modelSays(JSON.stringify({ movements: [], question }));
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
