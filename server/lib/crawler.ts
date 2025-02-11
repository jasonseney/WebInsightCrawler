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

  while (queue.length > 0 && pages.length < maxPages) {
    const url = queue.shift()!;
    if (visited.has(url)) continue;
    visited.add(url);

    try {
      const response = await fetch(url);
      const html = await response.text();
      const $ = cheerio.load(html);

      // Remove script tags, style tags, and comments
      $("script").remove();
      $("style").remove();
      $("noscript").remove();
      $("iframe").remove();

      const links = $("a")
        .map((_: number, el: cheerio.Element) => {
          const href = $(el).attr("href");
          if (!href) return null;
          try {
            const resolvedUrl = new URL(href, url);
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

      pages.push({
        url,
        title: $("title").text().trim() || url,
        content: $("body").text().trim(),
        links,
      });
    } catch (error) {
      console.error(`Error crawling ${url}:`, error);
    }
  }

  return pages;
}