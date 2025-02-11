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
      const { url } = insertWebsiteSchema.parse(req.body);
      const website = await storage.createWebsite({ url });

      // Start crawling in the background
      crawlWebsite(url).then(async (pages) => {
        const summarizedPages = await Promise.all(
          pages.map(async (page) => ({
            url: page.url,
            title: page.title,
            summary: await summarizePage(page.content),
            links: page.links,
          }))
        );

        await storage.updateWebsite(website.id, {
          status: "completed",
          pages: summarizedPages,
        });
      }).catch(async (error: Error) => {
        await storage.updateWebsite(website.id, {
          status: "error",
        });
        console.error("Crawling error:", error);
      });

      res.json(website);
    } catch (error) {
      if (error instanceof z.ZodError) {
        const validationError = fromZodError(error);
        res.status(400).json({ error: validationError.message });
      } else {
        res.status(500).json({ error: "Internal server error" });
      }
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
      if (!website) {
        res.status(404).json({ error: "Website not found" });
        return;
      }
      res.json(website);
    } catch (error) {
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