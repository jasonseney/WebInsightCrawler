
import { useQuery } from "@tanstack/react-query";
import type { Website } from "@shared/schema";

export function useWebsiteData(websiteId: number) {
  return useQuery<Website>({
    queryKey: [`/api/website/${websiteId}`],
    refetchInterval: (data) => {
      // Only poll when analysis is in progress
      if (!data) return 1000;
      if (data.status === "pending") return 1000;
      if (data.status === "error") return false;
      if (data.status === "completed") return false;
      return false;
    },
    retry: 3,
    retryDelay: 1000,
    enabled: !!websiteId,
    staleTime: 30000, // Consider data fresh for 30 seconds
    refetchOnWindowFocus: false, // Prevent unnecessary refetches
  });
}
import { useQuery } from "@tanstack/react-query";
import type { Website } from "@shared/schema";

export function useWebsiteData(websiteId: number) {
  return useQuery<Website>({
    queryKey: [`/api/website/${websiteId}`],
    refetchInterval: (data) => {
      if (!data) return 1000;
      if (data.status === "pending") return 1000;
      if (data.status === "error") return false;
      if (data.status === "completed") return false;
      return false;
    },
    retry: 3,
    retryDelay: 1000,
    enabled: !!websiteId,
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });
}
