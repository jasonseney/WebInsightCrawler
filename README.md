# WebInsightCrawler

WebInsightCrawler is a full-stack web application that scans a website, summarizes its pages with AI, and lets you chat with the extracted insights.

## What users can do

- **Submit a URL** on the home page to kick off analysis. The app accepts bare domains or full URLs and automatically prepends a protocol when needed.
- **Watch analysis progress** while the crawler fetches the site and AI summarization runs. Status messages update until the crawl finishes or encounters an error.
- **Review per-page summaries** once processing completes. Each analyzed page lists its title, summary (rendered as Markdown), and a link back to the source.
- **Ask follow-up questions** in a chat sidebar powered by the collected summaries, keeping context anchored to the crawled content.

## Running the app

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Set your OpenAI API key** so the server can summarize pages and answer chat prompts.
   ```bash
   export OPENAI_API_KEY=your_key_here
   ```
3. **Start in development mode** (Express API + Vite client served together on port 5000):
   ```bash
   npm run dev
   ```
4. **Build for production** (bundles the client and server):
   ```bash
   npm run build
   npm start
   ```

## How it works

### High-level flow
1. The homepage collects a URL and posts it to `POST /api/analyze`.
2. The server creates an in-memory record, crawls the main page first, and summarizes it with OpenAI.
3. It continues crawling up to 20 pages on the same domain, summarizes each, and streams progress via the website record.
4. The client polls `GET /api/website/:id` until status changes from `pending`, then renders summaries and page links.
5. Users can chat through `POST /api/chat/:websiteId`; responses use the stored summaries as context.

### Client experience
- **Routing & layout**: Wouter routes `/` to the URL submission form and `/analyze/:id` to the analysis + chat view, wrapped in a shared layout and React Query provider for API caching.
- **Submitting a site**: `UrlInput` posts the normalized URL to the analyze endpoint and redirects to the analysis page when the server acknowledges the request. Errors display via toasts if validation fails.
- **Progress + results**: `useWebsiteData` polls the website endpoint every second while the status is `pending`, and `AnalysisView` swaps between loading, error, and accordion-based page summaries with source links.
- **Conversational insights**: `ChatInterface` loads any existing chat history, shows Markdown-rendered turns, and posts new prompts. It invalidates the chat query to refresh responses after each send.

### Server behavior
- **Routes**: `registerRoutes` wires API endpoints. `/api/analyze` validates the URL, creates a website record, kicks off background crawling + summarization, and returns the record immediately. `/api/website/:id` exposes current crawl status and summaries. `/api/chat/:websiteId` stores chat history and calls OpenAI with website context.
- **Crawling**: `crawlWebsite` fetches the main page first, removes scripts/styles/iframes, extracts primary content or a cleaned body fallback, collects internal links, and then visits them breadth-first up to 20 pages on the same host.
- **AI summarization & chat**: `summarizePage` and `chatWithWebsite` call the `gpt-4o-mini` model with retries for rate limits, returning JSON-formatted summaries and contextual chat replies.
- **Storage**: A simple in-memory `MemStorage` tracks website records, pages, and chat transcripts. Data resets on server restart; a persistent database would be needed for long-term storage.

## Tech stack
- **Frontend**: React + TypeScript, Vite, Wouter, React Query, Shadcn UI components, Tailwind styles, and React Markdown for rich summaries.
- **Backend**: Express + TypeScript, Cheerio crawler, OpenAI SDK, and Zod validation. Drizzle schemas exist for future PostgreSQL persistence, though the current runtime uses in-memory storage.

