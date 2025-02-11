import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function summarizePage(content: string) {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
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
  } catch (error) {
    console.error("Error in summarizePage:", error);
    throw new Error("Failed to generate summary. Please try again later.");
  }
}

export async function chatWithWebsite(messages: Array<{ role: string; content: string }>) {
  try {
    const formattedMessages: ChatCompletionMessageParam[] = messages.map(msg => ({
      role: msg.role as "user" | "assistant" | "system",
      content: msg.content
    }));

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant answering questions about the analyzed website content. Be concise and accurate.",
        },
        ...formattedMessages,
      ],
    });

    return response.choices[0].message.content || "";
  } catch (error) {
    console.error("Error in chatWithWebsite:", error);
    throw new Error("Failed to process chat message. Please try again later.");
  }
}