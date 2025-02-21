
import { useQuery } from "@tanstack/react-query";
import type { Website } from "@shared/schema";

export function useWebsiteData(websiteId: number) {
  return useQuery<Website>({
    queryKey: [`/api/website/${websiteId}`],
    refetchInterval: (data) => {
      console.log("Polling check - Current data:", {
        status: data?.status,
        message: data?.statusMessage,
        pagesCount: data?.pages?.length
      });
      
      if (!data || data.status === "pending") {
        console.log("Continuing to poll...");
        return 1000;
      }
      console.log("Stopping poll - Status:", data.status);
      return false;
    },
    retry: 3,
    retryDelay: 1000,
    enabled: !!websiteId,
    refetchOnWindowFocus: true,
  });
}
