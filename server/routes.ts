import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { crawlWebsite } from "./lib/crawler";
import { summarizePage, chatWithWebsite } from "./lib/openai";
import { insertWebsiteSchema } from "@shared/schema";
import { z } from "zod";
import { fromZodError } from "zod-validation-error";

export function registerRoutes(app: Express): Server {
  app.post("/api/analyze", async (req, res) => {
    try {
      console.log("Analyzing website, request body:", req.body);

      try {
        const parseResult = insertWebsiteSchema.safeParse(req.body);
        if (!parseResult.success) {
          console.error("Validation error details:", parseResult.error);
          throw parseResult.error;
        }
        const { url } = parseResult.data;
        console.log("URL validation passed:", url);

        const website = await storage.createWebsite({ url });
        console.log("Created website entry:", website);

        // Start crawling in the background
        crawlWebsite(url).then(async (pages) => {
          console.log(`Crawled ${pages.length} pages`);
          try {
            let processedPages = 0;
            const summarizedPages = await Promise.all(
              pages.map(async (page) => {
                try {
                  await storage.updateWebsite(website.id, {
                    statusMessage: `Analyzing page: ${page.title} (${processedPages + 1}/${pages.length})`,
                  });
                  const summary = await summarizePage(page.content);
                  processedPages++;
                  return {
                    url: page.url,
                    title: page.title,
                    summary,
                    links: page.links,
                  };
                } catch (error: any) {
                  console.error(`Error summarizing page ${page.url}:`, error);
                  return {
                    url: page.url,
                    title: page.title,
                    summary: "Failed to generate summary: " + (error.message || "Unknown error"),
                    links: page.links,
                  };
                }
              })
            );

            await storage.updateWebsite(website.id, {
              status: "completed",
              statusMessage: "Analysis completed",
              pages: summarizedPages,
            });
            console.log("Website analysis completed");
          } catch (error: any) {
            console.error("Error during page summarization:", error);
            await storage.updateWebsite(website.id, {
              status: "error",
              statusMessage: error.message || "Failed to summarize pages",
            });
          }
        }).catch(async (error: any) => {
          console.error("Error during crawling:", error);
          await storage.updateWebsite(website.id, {
            status: "error",
            statusMessage: error.message || "Failed to crawl website",
          });
        });

        res.json(website);
      } catch (validationError) {
        console.error("Validation error:", validationError);
        if (validationError instanceof z.ZodError) {
          const error = fromZodError(validationError);
          res.status(400).json({ error: error.message });
          return;
        }
        throw validationError;
      }
    } catch (error: any) {
      console.error("Error in /api/analyze:", error);
      const statusCode = error.status || 500;
      const message = error.message || "Internal server error";
      res.status(statusCode).json({ error: message });
    }
  });

  app.get("/api/website/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        res.status(400).json({ error: "Invalid website ID" });
        return;
      }

      const website = await storage.getWebsite(id);
      console.log("Fetching website:", id, "Result:", website);
      if (!website) {
        res.status(404).json({ error: "Website not found" });
        return;
      }
      res.json(website);
    } catch (error) {
      console.error("Error in /api/website/:id:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/chat/:websiteId", async (req, res) => {
    try {
      const websiteId = parseInt(req.params.websiteId);
      if (isNaN(websiteId)) {
        res.status(400).json({ error: "Invalid website ID" });
        return;
      }

      const chat = await storage.getChat(websiteId);
      if (!chat) {
        // Instead of 404, return an empty chat object
        res.json({ 
          id: 0,
          websiteId,
          messages: [] 
        });
        return;
      }
      res.json(chat);
    } catch (error) {
      console.error("Error in GET /api/chat/:websiteId:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/chat/:websiteId", async (req, res) => {
    try {
      const websiteId = parseInt(req.params.websiteId);
      if (isNaN(websiteId)) {
        res.status(400).json({ error: "Invalid website ID" });
        return;
      }

      const { message } = z.object({ message: z.string() }).parse(req.body);

      let chat = await storage.getChat(websiteId);
      if (!chat) {
        chat = await storage.createChat(websiteId);
      }

      const messages = [...(chat.messages || []), { role: "user" as const, content: message }];
      const response = await chatWithWebsite(messages);

      messages.push({ role: "assistant" as const, content: response });
      chat = await storage.updateChat(chat.id, messages);

      res.json(chat);
    } catch (error) {
      console.error("Error in POST /api/chat/:websiteId:", error);
      if (error instanceof z.ZodError) {
        const validationError = fromZodError(error);
        res.status(400).json({ error: validationError.message });
      } else {
        res.status(500).json({ error: "Internal server error" });
      }
    }
  });

  return createServer(app);
}