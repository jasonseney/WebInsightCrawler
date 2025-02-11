import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import type { Website } from "@shared/schema";
import AnalysisView from "@/components/analysis-view";
import ChatInterface from "@/components/chat-interface";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

export default function Analyze() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();

  // Redirect to home if no id
  if (!id) {
    navigate("/");
    return null;
  }

  const websiteId = parseInt(id);
  const { data: website, isLoading } = useQuery<Website>({
    queryKey: ["/api/website", websiteId],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F7FAFC] p-4">
        <div className="max-w-6xl mx-auto">
          <Skeleton className="h-8 w-64 mb-4" />
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-48 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!website) {
    return (
      <div className="min-h-screen bg-[#F7FAFC] p-4">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Website not found</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7FAFC] p-4">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <AnalysisView website={website} />
        </div>
        <div>
          <ChatInterface websiteId={websiteId} />
        </div>
      </div>
    </div>
  );
}