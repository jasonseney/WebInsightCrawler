import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Using gpt-4o-mini as it's the model available according to rate limits
const MODEL = "gpt-4o-mini";

async function wait(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  baseDelay = 1000
): Promise<T> {
  let lastError;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;

      // Only retry on rate limit errors
      if (error?.response?.status !== 429) {
        throw error;
      }

      if (i < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, i); // exponential backoff
        console.log(`Rate limited, retrying in ${delay}ms...`);
        await wait(delay);
      }
    }
  }

  throw lastError;
}

export async function summarizePage(content: string) {
  try {
    console.log("Starting page summarization...");
    const response = await withRetry(async () => {
      console.log("Making OpenAI API request for summary...");
      return await openai.chat.completions.create({
        model: MODEL,
        messages: [
          {
            role: "system",
            content: "Summarize the webpage content in a concise manner. Focus on key points and main topics. Output as JSON with format: { summary: string }",
          },
          { role: "user", content },
        ],
        response_format: { type: "json_object" },
      });
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return result.summary;
  } catch (error: any) {
    console.error("Error in summarizePage:", error);

    // Handle specific OpenAI API errors
    if (error?.response?.status === 404) {
      throw new Error("Model access error: Your API key may not have access to GPT-4o-mini. Please check your OpenAI account settings and billing status.");
    } else if (error?.response?.status === 401) {
      throw new Error("Authentication error: Please check your OpenAI API key.");
    } else if (error?.response?.status === 429) {
      throw new Error("Rate limit exceeded: The API request quota has been reached. Please try again later or upgrade your plan.");
    } else {
      throw new Error("Failed to generate summary. Please try again later.");
    }
  }
}

export async function chatWithWebsite(messages: Array<{ role: string; content: string }>, websiteContext?: string) {
  try {
    const formattedMessages: ChatCompletionMessageParam[] = messages.map(msg => ({
      role: msg.role as "user" | "assistant" | "system",
      content: msg.content
    }));

    // Add website context to system message
    const systemMessage = {
      role: "system",
      content: `You are a helpful assistant answering questions about the analyzed website content. ${
        websiteContext ? `\n\nWebsite context:\n${websiteContext}` : ''
      }\n\nBe concise and accurate in your responses.`,
    };

    const response = await withRetry(async () => {
      return await openai.chat.completions.create({
        model: MODEL,
        messages: [
          systemMessage,
          ...formattedMessages,
        ],
      });
    });

    return response.choices[0].message.content || "";
  } catch (error: any) {
    console.error("Error in chatWithWebsite:", error);

    if (error?.response?.status === 404) {
      throw new Error("Model access error: Your API key may not have access to GPT-4o-mini. Please check your OpenAI account settings and billing status.");
    } else if (error?.response?.status === 401) {
      throw new Error("Authentication error: Please check your OpenAI API key.");
    } else if (error?.response?.status === 429) {
      throw new Error("Rate limit exceeded: The API request quota has been reached. Please try again later or upgrade your plan.");
    } else {
      throw new Error("Failed to process chat message. Please try again later.");
    }
  }
}