import * as cheerio from "cheerio";

export async function crawlWebsite(startUrl: string, maxPages = 10) {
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
    const response = await fetch(startUrl);
    const html = await response.text();
    const $ = cheerio.load(html);

    // Remove script tags, style tags, and comments
    $("script").remove();
    $("style").remove();
    $("noscript").remove();
    $("iframe").remove();

    const title = $("title").text().trim() || baseUrl.hostname;
    console.log("Processing main page:", title);

    // Collect all links before continuing with crawl
    const links = $("a")
      .map((_: number, el: cheerio.Element) => {
        const href = $(el).attr("href");
        if (!href) return null;

        try {
          // Handle relative URLs
          if (href.startsWith('/')) {
            const resolvedUrl = new URL(href, baseUrl);
            console.log("Found relative URL, resolved to:", resolvedUrl.href);
            return resolvedUrl.href;
          }

          // Handle absolute URLs
          const resolvedUrl = new URL(href, baseUrl);
          if (resolvedUrl.hostname === baseUrl.hostname) {
            return resolvedUrl.href;
          }
        } catch (e) {
          console.log("Invalid URL:", href, e);
          return null;
        }
        return null;
      })
      .get()
      .filter((url: string | null): url is string => url !== null);

    // Add main page to results
    pages.push({
      url: startUrl,
      title,
      content: $("body").text().trim(),
      links,
    });

    visited.add(startUrl);
    queue.push(...links);
    console.log(`Found ${links.length} links on main page`);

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
      console.log("Crawling sub-page:", url);
      const response = await fetch(url);
      const html = await response.text();
      const $ = cheerio.load(html);

      // Remove script tags, style tags, and comments
      $("script").remove();
      $("style").remove();
      $("noscript").remove();
      $("iframe").remove();

      const title = $("title").text().trim() || url;
      console.log("Processing sub-page:", title);

      const links = $("a")
        .map((_: number, el: cheerio.Element) => {
          const href = $(el).attr("href");
          if (!href) return null;

          try {
            // Handle relative URLs
            if (href.startsWith('/')) {
              const resolvedUrl = new URL(href, baseUrl);
              return resolvedUrl.href;
            }

            // Handle absolute URLs
            const resolvedUrl = new URL(href, baseUrl);
            if (
              resolvedUrl.hostname === baseUrl.hostname &&
              !visited.has(resolvedUrl.href)
            ) {
              return resolvedUrl.href;
            }
          } catch (e) {
            return null;
          }
          return null;
        })
        .get()
        .filter((url: string | null): url is string => url !== null);

      queue.push(...links);
      console.log(`Found ${links.length} new links on page:`, title);

      pages.push({
        url,
        title,
        content: $("body").text().trim(),
        links,
      });
    } catch (error) {
      console.error(`Error crawling ${url}:`, error);
    }
  }

  console.log(`Crawling completed. Processed ${pages.length} pages.`);
  return pages;
}