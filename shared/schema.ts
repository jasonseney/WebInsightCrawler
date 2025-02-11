import { pgTable, text, serial, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const websites = pgTable("websites", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  status: text("status").notNull().default("pending"),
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

// Enhanced URL validation with better error messages and more permissive validation
export const insertWebsiteSchema = createInsertSchema(websites)
  .pick({
    url: true,
  })
  .extend({
    url: z
      .string()
      .min(1, "URL is required")
      .transform((val) => {
        try {
          const url = new URL(val);
          return url.toString();
        } catch {
          try {
            const url = new URL(`https://${val}`);
            return url.toString();
          } catch {
            throw new Error("Invalid URL format");
          }
        }
      }),
  });

export const insertChatSchema = createInsertSchema(chats).pick({
  websiteId: true,
});

export type InsertWebsite = z.infer<typeof insertWebsiteSchema>;
export type Website = typeof websites.$inferSelect;
export type Chat = typeof chats.$inferSelect;