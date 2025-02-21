
import { useQuery } from "@tanstack/react-query";
import type { Website } from "@shared/schema";

export function useWebsiteData(websiteId: number) {
  return useQuery<Website>({
    queryKey: [`/api/website/${websiteId}`],
    refetchInterval: (data) => {
      // Ensure we poll while analysis is pending or no data yet
      if (!data || data.status === "pending") {
        return 1000;
      }
      return false;
    },
    retry: 3,
    retryDelay: 1000,
    enabled: !!websiteId,
    refetchOnWindowFocus: true,
  });
}
