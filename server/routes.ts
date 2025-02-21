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

        // Start processing in the background
        (async () => {
          try {
            // Update status to show we're fetching the main page
            await storage.updateWebsite(website.id, {
              status: "pending",
              statusMessage: "Starting website analysis...",
            });

            console.log("Crawling website:", url);
            // Get the main page first
            const mainPage = await crawlWebsite(url, 1); // Only get main page first
            if (!mainPage || mainPage.length === 0) {
              throw new Error("Failed to fetch the main page");
            }

            console.log(
              "Main page crawled, generating summary for:",
              mainPage[0].title,
            );
            // Update status for main page analysis
            await storage.updateWebsite(website.id, {
              statusMessage: `Analyzing main page: ${mainPage[0].title}`,
            });

            // Analyze main page
            const mainPageSummary = await summarizePage(mainPage[0].content);
            console.log("Main page summary generated");

            // Update with main page results
            await storage.updateWebsite(website.id, {
              status: "pending",
              statusMessage: "Main page analyzed, crawling linked pages...",
              pages: [
                {
                  url: mainPage[0].url,
                  title: mainPage[0].title,
                  summary: mainPageSummary,
                  links: mainPage[0].links,
                },
              ],
            });

            // Now crawl additional pages
            const allPages = await crawlWebsite(url);
            const totalPages = Math.min(allPages.length, 20); // Limit to 20 pages
            console.log(`Found ${totalPages} pages to analyze`);

            await storage.updateWebsite(website.id, {
              status: "pending",
              statusMessage: `Found ${totalPages} pages to analyze`,
            });

            // Process pages sequentially to maintain accurate status
            const summarizedPages = [];
            for (let i = 1; i < totalPages; i++) {
              const page = allPages[i];
              try {
                console.log(
                  `Analyzing page ${i + 1} of ${allPages.length}: ${page.title}`,
                );
                await storage.updateWebsite(website.id, {
                  status: "pending",
                  statusMessage: `Analyzing page ${i + 1} of ${allPages.length}: ${page.title}`,
                  pages: [...(website.pages || []), ...summarizedPages],
                });

                const summary = await summarizePage(page.content);
                summarizedPages.push({
                  url: page.url,
                  title: page.title,
                  summary,
                  links: page.links,
                });
              } catch (error: any) {
                console.error(`Error summarizing page ${page.url}:`, error);
                summarizedPages.push({
                  url: page.url,
                  title: page.title,
                  summary:
                    "Failed to generate summary: " +
                    (error.message || "Unknown error"),
                  links: page.links,
                });
              }
            }

            await storage.updateWebsite(website.id, {
              status: "completed",
              statusMessage: "Analysis completed successfully",
              pages: [
                ...(website.pages || []), // Keep the main page
                ...summarizedPages,
              ],
            });
            console.log("Website analysis completed successfully");
          } catch (error: any) {
            console.error("Error during analysis:", error);
            await storage.updateWebsite(website.id, {
              status: "error",
              statusMessage: error.message || "Failed to analyze website",
            });
          }
        })();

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
          messages: [],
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

      const website = await storage.getWebsite(websiteId);
      if (!website) {
        res.status(404).json({ error: "Website not found" });
        return;
      }

      let chat = await storage.getChat(websiteId);
      if (!chat) {
        chat = await storage.createChat(websiteId);
      }

      // Create website context from available summaries
      const websiteContext = website.pages
        ?.map((page) => `Page: ${page.title}\nSummary: ${page.summary}`)
        .join("\n\n");

      const messages = [
        ...(chat.messages || []),
        { role: "user" as const, content: message },
      ];
      const response = await chatWithWebsite(messages, websiteContext);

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
