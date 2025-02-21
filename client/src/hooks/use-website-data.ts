import { useQuery } from "@tanstack/react-query";
import type { Website } from "@shared/schema";

export function useWebsiteData(websiteId: number) {
  return useQuery<Website>({
    queryKey: [`/api/website/${websiteId}`],
    refetchInterval: (data) => {
      // Only poll while analysis is pending
      return data?.status === "pending" ? 1000 : false;
    },
    retry: 3,
    retryDelay: 1000,
    enabled: !!websiteId,
    staleTime: 0, // Always fetch fresh data
    refetchOnWindowFocus: true, // Refetch when window regains focus
  });
}