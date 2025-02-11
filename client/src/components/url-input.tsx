import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Website } from "@shared/schema";

export default function UrlInput() {
  const [url, setUrl] = useState("");
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const mutation = useMutation({
    mutationFn: async (url: string) => {
      console.log("Analyzing URL:", url);
      const res = await apiRequest("POST", "/api/analyze", { url });
      const data = (await res.json()) as Website;
      console.log("Server response:", data);
      return data;
    },
    onSuccess: (data) => {
      console.log("Analysis successful, navigating to:", `/analyze/${data.id}`);
      navigate(`/analyze/${data.id}`);
    },
    onError: async (error: Error) => {
      console.error("Analysis error:", error);
      const message = error.message;
      toast({
        variant: "destructive",
        title: "Error analyzing website",
        description: message.includes("url")
          ? "Please enter a valid URL including https:// or http://"
          : message,
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;

    // Ensure URL has protocol
    let urlToAnalyze = url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      urlToAnalyze = `https://${url}`;
    }

    console.log("Submitting URL for analysis:", urlToAnalyze);
    mutation.mutate(urlToAnalyze);
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <Input
        type="url"
        placeholder="Enter website URL"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        required
        className="flex-1"
      />
      <Button
        type="submit"
        disabled={mutation.isPending}
        className="bg-[#3182CE] hover:bg-[#2C5282]"
      >
        {mutation.isPending ? "Analyzing..." : "Analyze"}
      </Button>
    </form>
  );
}