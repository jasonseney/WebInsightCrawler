import { pgTable, text, serial, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const websites = pgTable("websites", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  status: text("status").notNull().default("pending"),
  statusMessage: text("status_message"),
  pages: jsonb("pages").$type<Array<{
    url: string;
    title: string;
    summary: string;
    links: string[];
  }>>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const chats = pgTable("chats", {
  id: serial("id").primaryKey(),
  websiteId: serial("website_id").references(() => websites.id),
  messages: jsonb("messages").$type<Array<{
    role: "user" | "assistant";
    content: string;
  }>>(),
});

// Simplified URL validation that's more permissive
export const insertWebsiteSchema = z.object({
  url: z.string()
    .min(1, "URL is required")
    .transform((val) => {
      console.log("Validating URL:", val);
      // First try parsing as-is
      try {
        const url = new URL(val);
        console.log("URL parsed successfully:", url.toString());
        return url.toString();
      } catch (error) {
        console.log("Initial URL parse failed, trying with https://");
        // If that fails, try adding https://
        try {
          const urlWithProtocol = val.startsWith('http') ? val : `https://${val}`;
          const url = new URL(urlWithProtocol);
          console.log("URL parsed successfully with https://:", url.toString());
          return url.toString();
        } catch (error) {
          console.error("URL validation failed completely:", error);
          throw new Error("Invalid URL format - please ensure it's a valid web address");
        }
      }
    })
});

export const insertChatSchema = createInsertSchema(chats).pick({
  websiteId: true,
});

export type InsertWebsite = z.infer<typeof insertWebsiteSchema>;
export type Website = typeof websites.$inferSelect;
export type Chat = typeof chats.$inferSelect;