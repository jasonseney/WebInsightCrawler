import { type Website, type Chat, type InsertWebsite } from "@shared/schema";

export interface IStorage {
  createWebsite(website: InsertWebsite): Promise<Website>;
  getWebsite(id: number): Promise<Website | undefined>;
  updateWebsite(id: number, website: Partial<Website>): Promise<Website>;
  getChat(websiteId: number): Promise<Chat | undefined>;
  createChat(websiteId: number): Promise<Chat>;
  updateChat(id: number, messages: Chat["messages"]): Promise<Chat>;
}

export class MemStorage implements IStorage {
  private websites: Map<number, Website>;
  private chats: Map<number, Chat>;
  private websiteId: number;
  private chatId: number;

  constructor() {
    this.websites = new Map();
    this.chats = new Map();
    this.websiteId = 1;
    this.chatId = 1;
  }

  async createWebsite(website: InsertWebsite): Promise<Website> {
    const id = this.websiteId++;
    const newWebsite: Website = {
      id,
      ...website,
      status: "pending",
      pages: [],
      createdAt: new Date(),
    };
    this.websites.set(id, newWebsite);
    return newWebsite;
  }

  async getWebsite(id: number): Promise<Website | undefined> {
    return this.websites.get(id);
  }

  async updateWebsite(id: number, update: Partial<Website>): Promise<Website> {
    const website = this.websites.get(id);
    if (!website) throw new Error("Website not found");
    const updated = { ...website, ...update };
    this.websites.set(id, updated);
    return updated;
  }

  async getChat(websiteId: number): Promise<Chat | undefined> {
    return Array.from(this.chats.values()).find(
      (chat) => chat.websiteId === websiteId,
    );
  }

  async createChat(websiteId: number): Promise<Chat> {
    const id = this.chatId++;
    const chat: Chat = {
      id,
      websiteId,
      messages: [],
    };
    this.chats.set(id, chat);
    return chat;
  }

  async updateChat(id: number, messages: Chat["messages"]): Promise<Chat> {
    const chat = this.chats.get(id);
    if (!chat) throw new Error("Chat not found");
    const updated = { ...chat, messages };
    this.chats.set(id, updated);
    return updated;
  }
}

export const storage = new MemStorage();
