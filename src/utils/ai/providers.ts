export type AiProvider = "groq" | "openai";
export type AiHistoryMessage = { role: "user" | "assistant"; content: string };

export type ProviderOptions = {
  provider: AiProvider;
  systemPrompt: string;
  history: AiHistoryMessage[];
  message: string;
  useWebSearch: boolean;
  signal: AbortSignal;
};

export class AiProviderError extends Error {
  constructor(
    message: string,
    readonly status = 502,
    readonly retryAfter?: string,
  ) {
    super(message);
    this.name = "AiProviderError";
  }
}

export function chooseAiProvider(useWebSearch: boolean): AiProvider | null {
  // OpenAI is the primary provider. Groq is selected only when OpenAI is
  // unavailable and the request does not depend on OpenAI's native web search.
  if (process.env.OPENAI_API_KEY?.trim()) return "openai";
  if (!useWebSearch && process.env.GROQ_API_KEY?.trim()) return "groq";
  return null;
}

function providerKey(provider: AiProvider) {
  if (provider === "openai") return process.env.OPENAI_API_KEY?.trim();
  return process.env.GROQ_API_KEY?.trim();
}

function providerModel(provider: AiProvider) {
  if (provider === "openai") return process.env.OPENAI_MODEL?.trim() || "gpt-6-luna";
  return process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-20b";
}

function requestBody(provider: AiProvider, options: ProviderOptions, model: string) {
  const conversation = [
    ...options.history.map(({ role, content }) => ({ role, content })),
    { role: "user" as const, content: options.message },
  ];

  if (provider === "openai") {
    return {
      model,
      instructions: options.systemPrompt,
      input: conversation,
      max_output_tokens: 1200,
      stream: true,
      ...(options.useWebSearch ? { tools: [{ type: "web_search" }] } : {}),
    };
  }

  return {
    model,
    messages: [
      { role: "system", content: options.systemPrompt },
      ...conversation,
    ],
    temperature: 0.45,
    max_completion_tokens: 1200,
    stream: true,
  };
}

function markdownSafe(value: string) {
  return value.replace(/[\[\]\\]/g, "\\$&").replace(/[\r\n]+/g, " ").trim();
}

function normalizedStream(upstream: ReadableStream<Uint8Array>, provider: AiProvider, signal: AbortSignal) {
  const reader = upstream.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const sources = new Map<string, string>();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const write = (value: string) => controller.enqueue(encoder.encode(value));
      const writeText = (content: string) => {
        if (!content) return;
        write(`data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`);
      };
      const addSource = (title: unknown, rawUrl: unknown) => {
        if (typeof rawUrl !== "string") return;
        try {
          const url = new URL(rawUrl);
          if (url.protocol !== "https:" && url.protocol !== "http:") return;
          const label = typeof title === "string" && title.trim() ? title.trim() : url.hostname;
          sources.set(url.toString(), label);
        } catch {
          // Ignore malformed source annotations from the upstream provider.
        }
      };

      const pump = async () => {
        let buffer = "";
        let streamError = "";
        const consumeFrame = (frame: string) => {
          const lines = frame.split(/\r?\n/);
          const eventName = lines.find((line) => line.startsWith("event:"))?.slice(6).trim() || "";
          const data = lines.filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("\n");
          if (!data || data === "[DONE]") return;

          let payload: Record<string, unknown>;
          try {
            payload = JSON.parse(data) as Record<string, unknown>;
          } catch {
            return;
          }

          if (provider === "groq") {
            const choices = payload.choices as { delta?: { content?: unknown } }[] | undefined;
            const content = choices?.[0]?.delta?.content;
            if (typeof content === "string") writeText(content);
            return;
          }

          if (provider === "openai") {
            if (eventName === "response.output_text.delta" && typeof payload.delta === "string") {
              writeText(payload.delta);
            } else if (eventName === "response.completed") {
              const response = payload.response as { output?: { content?: { annotations?: { type?: string; url?: string; title?: string; url_citation?: { url?: string; title?: string } }[] }[] }[] } | undefined;
              for (const item of response?.output || []) {
                for (const content of item.content || []) {
                  for (const annotation of content.annotations || []) {
                    const citation = annotation.url_citation;
                    addSource(citation?.title || annotation.title, citation?.url || annotation.url);
                  }
                }
              }
            } else if (eventName === "response.failed" || eventName === "error") {
              const error = payload.error as { message?: unknown } | undefined;
              streamError = typeof error?.message === "string" ? error.message : "The AI provider ended the response early.";
            }
            return;
          }

        };

        try {
          while (!signal.aborted) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const frames = buffer.split(/\r?\n\r?\n/);
            buffer = frames.pop() || "";
            for (const frame of frames) consumeFrame(frame);
            if (streamError) break;
          }
          buffer += decoder.decode();
          if (buffer.trim() && !streamError) consumeFrame(buffer);
          if (streamError) writeText(`\n\nJACK AI stopped while generating this reply. Please try again.`);
          if (sources.size) {
            const citations = [...sources.entries()].slice(0, 6)
              .map(([url, title]) => `- [${markdownSafe(title)}](${url})`).join("\n");
            writeText(`\n\n**Sources**\n${citations}`);
          }
          if (!signal.aborted) {
            write("data: [DONE]\n\n");
            controller.close();
          }
        } catch {
          if (!signal.aborted) {
            writeText("JACK AI lost its connection to the AI provider. Please try again.");
            write("data: [DONE]\n\n");
            controller.close();
          }
        } finally {
          reader.releaseLock();
        }
      };

      void pump();
    },
    cancel(reason) {
      void reader.cancel(reason);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "private, no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}

async function fetchProviderResponse(options: ProviderOptions) {
  const apiKey = providerKey(options.provider);
  if (!apiKey) {
    const envName = options.provider === "openai" ? "OPENAI_API_KEY" : "GROQ_API_KEY";
    throw new AiProviderError(`JACK AI is not configured yet. Add ${envName} to the server environment.`, 503);
  }
  if (options.provider === "groq" && options.useWebSearch) {
    throw new AiProviderError("Live web search needs OpenAI. Add OPENAI_API_KEY to the server environment.", 503);
  }

  const model = providerModel(options.provider);
  const endpoint = options.provider === "openai"
    ? "https://api.openai.com/v1/responses"
    : "https://api.groq.com/openai/v1/chat/completions";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  headers.Authorization = `Bearer ${apiKey}`;

  let upstream: Response;
  try {
    upstream = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(requestBody(options.provider, options, model)),
      signal: AbortSignal.any([options.signal, AbortSignal.timeout(60_000)]),
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new AiProviderError("The AI service took too long to respond. Please try again.", 504);
    }
    throw new AiProviderError("JACK AI couldn’t connect to its provider. Check the server connection and try again.", 503);
  }

  if (!upstream.ok) {
    const payload = await upstream.json().catch(() => ({})) as {
      error?: { message?: string };
      message?: string;
    };
    const safeMessage = upstream.status === 429
      ? "JACK AI is handling many requests right now. Please wait a few seconds, then try again."
      : "The AI service could not complete that request. Check the provider key, model setting, and billing status.";
    console.error(`JACK AI ${options.provider} request failed:`, upstream.status, payload.error?.message || payload.message || "No provider error message.");
    throw new AiProviderError(safeMessage, upstream.status === 429 ? 429 : 502, upstream.headers.get("retry-after") || undefined);
  }

  if (!upstream.body) throw new AiProviderError("The AI provider returned an empty response. Please try again.", 502);
  return upstream;
}

export async function streamAiReply(options: ProviderOptions) {
  let upstream: Response;
  let provider = options.provider;

  try {
    upstream = await fetchProviderResponse(options);
  } catch (primaryError) {
    const canUseGroqBackup = options.provider === "openai" && Boolean(process.env.GROQ_API_KEY?.trim()) && !options.signal.aborted;
    if (!canUseGroqBackup) throw primaryError;

    // Groq has no matching web-search tool here, so the backup still answers
    // the learner's question but cannot provide live search citations.
    console.warn("JACK AI OpenAI request failed; using the configured Groq backup.");
    upstream = await fetchProviderResponse({ ...options, provider: "groq", useWebSearch: false });
    provider = "groq";
  }

  const response = normalizedStream(upstream.body!, provider, options.signal);
  response.headers.set("X-AI-Provider", provider);
  return response;
}
