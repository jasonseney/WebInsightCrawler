import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Chat } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { MessagesSquare, Send } from "lucide-react";
import ReactMarkdown from "react-markdown";

interface Props {
  websiteId: number;
}

export default function ChatInterface({ websiteId }: Props) {
  const [message, setMessage] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: chat, isFetched } = useQuery<Chat>({
    queryKey: [`/api/chat/${websiteId}`],
    retry: false,
    enabled:true //Ensure query runs initially
  });

  const mutation = useMutation({
    mutationFn: async (message: string) => {
      const res = await apiRequest("POST", `/api/chat/${websiteId}`, {
        message,
      });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/chat/${websiteId}`] });
      setMessage("");
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    mutation.mutate(message);
  };

  return (
    <Card className="h-[400px]">
      <CardHeader className="py-3">
        <CardTitle className="flex items-center gap-2 text-[#2D3748] text-sm">
          <MessagesSquare className="h-4 w-4" />
          Chat
        </CardTitle>
      </CardHeader>
      <CardContent className="h-[calc(100%-4rem)] flex flex-col">
        <ScrollArea className="flex-1 mb-2">
          <div className="space-y-2">
            {chat?.messages?.map((msg, i) => (
              <div
                key={i}
                className={`p-2 rounded-lg ${
                  msg.role === "user"
                    ? "bg-[#3182CE] text-white ml-8"
                    : "bg-[#EDF2F7] text-[#2D3748] mr-8"
                } prose prose-sm max-w-none`}
              >
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
            ))}
          </div>
        </ScrollArea>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask a question..."
            className="resize-none min-h-[40px] max-h-[80px]"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
          />
          <Button
            type="submit"
            size="icon"
            disabled={mutation.isPending}
            className="bg-[#3182CE] hover:bg-[#2C5282]"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}