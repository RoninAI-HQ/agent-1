import { VALID_PROVIDERS } from "./providers/index.js";
import AnthropicProvider from "./providers/AnthropicProvider.js";
import OpenAIProvider from "./providers/OpenAIProvider.js";
import OllamaProvider from "./providers/OllamaProvider.js";

let llmClient = null;

function getProviderOptions(options = {}) {
  const apiKey = process.env.LLM_API_KEY;
  const baseURL = process.env.LLM_BASE_URL;

  return {
    ...options,
    ...(apiKey && { apiKey }),
    ...(baseURL && { baseURL })
  };
}

export function createProvider(provider, options = {}) {
  const providerOptions = getProviderOptions(options);

  switch (provider) {
    case "anthropic":
      return new AnthropicProvider(providerOptions);
    case "openai":
      return new OpenAIProvider(providerOptions);
    case "ollama":
      return new OllamaProvider(providerOptions);
    default:
      throw new Error(
        `Unknown LLM provider: "${provider}". Valid providers: ${VALID_PROVIDERS.join(", ")}`
      );
  }
}

/**
 * Get the LLM client, lazy-initializing to Anthropic if not yet configured
 * @returns {LLMProvider}
 */
export function getLLMClient() {
  if (!llmClient) {
    llmClient = createProvider("anthropic");
  }
  return llmClient;
}

export default getLLMClient;
