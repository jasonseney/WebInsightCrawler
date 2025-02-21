import * as cheerio from "cheerio";

const MAX_TOTAL_PAGES = 100; // Added maximum page limit

function normalizeUrl(url: string): string {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.href;
  } catch (e) {
    console.warn("Failed to normalize URL:", url, e);
    return url; // Return original URL if normalization fails
  }
}

export async function crawlWebsite(startUrl: string, maxPages = MAX_TOTAL_PAGES) {
  const visited = new Set<string>();
  const queue: string[] = [startUrl];
  const pages: Array<{
    url: string;
    title: string;
    content: string;
    links: string[];
  }> = [];

  const baseUrl = new URL(startUrl);
  console.log("Starting crawl of:", startUrl);

  // Process the main page first
  try {
    console.log("Crawling main page:", startUrl);

    const $ = await cheerio.fromURL(startUrl);

    console.log("Loaded main page HTML, extracting content...");

    // Remove script tags, style tags, and comments
    $("script").remove();
    $("style").remove();
    $("noscript").remove();
    $("iframe").remove();

    const title = $("title").text().trim() || baseUrl.hostname;
    console.log("Processing main page: ", title);    

    // Extract main content from article or main elements if they exist
    let content = "";
    const mainContent = $("article, main, .main-content, #main-content").first();

    if (mainContent.length > 0) {
      content = mainContent.text().trim();
      console.log("Main content extracted.");
    } else {
      // Fallback to body content with better cleaning
      content = $("body")
        .clone() // Clone to not affect the original
        .find("header, footer, nav, aside, #sidebar")
        .remove()
        .end()
        .text()
        .trim();
      console.log("Backup body content extracted.");
    }

    // Collect all links before continuing with crawl
    const links = new Set<string>();
    $("a").each((_, el) => {
      const href = $(el).attr("href");
      if (!href) return;

      try {
        // Handle relative URLs
        if (href.startsWith('/')) {
          const resolvedUrl = new URL(href, baseUrl);
          const normalizedUrl = normalizeUrl(resolvedUrl.href);
          if (resolvedUrl.pathname !== '/' && !visited.has(normalizedUrl)) {
            console.log("Found relative URL:", href, "-> resolved to:", normalizedUrl);
            links.add(normalizedUrl);
          }
        } else if (href.startsWith('http')) {
          // Handle absolute URLs
          const resolvedUrl = new URL(href);
          const normalizedUrl = normalizeUrl(resolvedUrl.href);
          if (resolvedUrl.hostname === baseUrl.hostname && !visited.has(normalizedUrl)) {
            console.log("Found local absolute URL:", normalizedUrl);
            links.add(normalizedUrl);
          }
        }
      } catch (e) {
        console.warn("Invalid URL:", href, "Error:", e.message);
      }
    });

    const uniqueLinks = Array.from(links);
    console.log("Found unique links on main page:", uniqueLinks.length);
    console.log("Link URLs:", uniqueLinks);

    // Add main page to results
    pages.push({
      url: startUrl,
      title,
      content,
      links: Array.from(links),
    });

    visited.add(startUrl);
    if (queue.length + pages.length < maxPages) {
      queue.push(...uniqueLinks);
    }
    console.log(`Found ${links.size} links on main page.  Queue size: ${queue.length}`);

  } catch (error) {
    console.error(`Error processing main page ${startUrl}:`, error);
    throw new Error(`Failed to process main page: ${error.message}`);
  }

  // Now process the remaining pages
  while (queue.length > 0 && pages.length < maxPages) {
    const url = queue.shift()!;
    if (visited.has(url)) continue;
    visited.add(url);

    try {
      console.log(`Crawling sub-page ${pages.length +1}/${maxPages}:`, url);
      const $ = await cheerio.fromURL(url);

      // Remove script tags, style tags, and comments
      $("script").remove();
      $("style").remove();
      $("noscript").remove();
      $("iframe").remove();

      const title = $("title").text().trim() || url;
      console.log("Processing sub-page:", title);

      // Extract content with the same strategy as main page
      let content = "";
      const mainContent = $("article, main, .main-content, #main-content").first();
      if (mainContent.length) {
        content = mainContent.text().trim();
      } else {
        content = $("body")
          .clone()
          .find("header, footer, nav, aside, #sidebar")
          .remove()
          .end()
          .text()
          .trim();
      }

      if (pages.length >= MAX_TOTAL_PAGES) {
        console.log(`Reached maximum page limit of ${MAX_TOTAL_PAGES}`);
        return pages;
      }

      const links = new Set<string>();
      $("a").each((_, el) => {
        const href = $(el).attr("href");
        if (!href) return;

        try {
          if (href.startsWith('/')) {
            const resolvedUrl = new URL(href, baseUrl);
            const normalizedUrl = normalizeUrl(resolvedUrl.href);
            if (resolvedUrl.pathname !== '/' && !visited.has(normalizedUrl)) {
              links.add(normalizedUrl);
            }
          } else if (href.startsWith('http')) {
            const resolvedUrl = new URL(href);
            const normalizedUrl = normalizeUrl(resolvedUrl.href);
            if (resolvedUrl.hostname === baseUrl.hostname && !visited.has(normalizedUrl)) {
              links.add(normalizedUrl);
            }
          }
        } catch (e) {
          console.log("Invalid URL:", href, e);
        }
      });

      // Only add new links if we haven't reached the limit
      if (queue.length + pages.length < MAX_TOTAL_PAGES) {
        queue.push(...Array.from(links));
      }
      console.log(`Found ${links.size} new links on page:`, title, `. Queue size: ${queue.length}`);

      pages.push({
        url,
        title,
        content,
        links: Array.from(links),
      });
    } catch (error) {
      console.error(`Error crawling ${url}:`, error);
    }
  }

  console.log(`Crawling completed. Processed ${pages.length} pages.`);
  return pages;
}