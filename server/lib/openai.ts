import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function summarizePage(content: string) {
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: "Summarize the webpage content in a concise manner. Focus on key points and main topics. Output as JSON with format: { summary: string }",
      },
      { role: "user", content },
    ],
    response_format: { type: "json_object" },
  });

  const result = JSON.parse(response.choices[0].message.content || "{}");
  return result.summary;
}

export async function chatWithWebsite(messages: Array<{ role: string; content: string }>) {
  const formattedMessages: ChatCompletionMessageParam[] = messages.map(msg => ({
    role: msg.role as "user" | "assistant" | "system",
    content: msg.content
  }));

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: "You are a helpful assistant answering questions about the analyzed website content. Be concise and accurate.",
      },
      ...formattedMessages,
    ],
  });

  return response.choices[0].message.content || "";
}