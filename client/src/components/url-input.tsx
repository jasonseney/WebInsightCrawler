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
    onError: (error: Error) => {
      console.error("Analysis error:", error);
      toast({
        variant: "destructive",
        title: "Error analyzing website",
        description: error.message,
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;
    console.log("Submitting URL for analysis:", url);
    mutation.mutate(url);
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