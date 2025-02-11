import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const MODEL = "gpt-4o";

export async function summarizePage(content: string) {
  try {
    const response = await openai.chat.completions.create({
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

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return result.summary;
  } catch (error: any) {
    console.error("Error in summarizePage:", error);

    // Handle specific OpenAI API errors
    if (error?.response?.status === 404) {
      throw new Error("Model access error: Your API key may not have access to GPT-4. Please check your OpenAI account settings and billing status.");
    } else if (error?.response?.status === 401) {
      throw new Error("Authentication error: Please check your OpenAI API key.");
    } else {
      throw new Error("Failed to generate summary. Please try again later.");
    }
  }
}

export async function chatWithWebsite(messages: Array<{ role: string; content: string }>) {
  try {
    const formattedMessages: ChatCompletionMessageParam[] = messages.map(msg => ({
      role: msg.role as "user" | "assistant" | "system",
      content: msg.content
    }));

    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant answering questions about the analyzed website content. Be concise and accurate.",
        },
        ...formattedMessages,
      ],
    });

    return response.choices[0].message.content || "";
  } catch (error: any) {
    console.error("Error in chatWithWebsite:", error);

    // Handle specific OpenAI API errors
    if (error?.response?.status === 404) {
      throw new Error("Model access error: Your API key may not have access to GPT-4. Please check your OpenAI account settings and billing status.");
    } else if (error?.response?.status === 401) {
      throw new Error("Authentication error: Please check your OpenAI API key.");
    } else {
      throw new Error("Failed to process chat message. Please try again later.");
    }
  }
}