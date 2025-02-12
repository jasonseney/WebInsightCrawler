import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import type { Website } from "@shared/schema";
import AnalysisView from "@/components/analysis-view";
import ChatInterface from "@/components/chat-interface";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

const DEBUG = true; // Enable to see more detailed error information

export default function Analyze() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();

  // Redirect to home if no id
  if (!id) {
    navigate("/");
    return null;
  }

  const websiteId = parseInt(id);
  const { data: website, isLoading, error } = useQuery<Website>({
    queryKey: [`/api/website/${websiteId}`],
    retry: 3,
    retryDelay: 1000,
    //onError: (error) => { //Removed this line
    //  console.error("Analysis query error:", error);
    //}
  });

  console.log("Debug - Analysis state:", { 
    websiteId, 
    website, 
    isLoading, 
    error: error instanceof Error ? error.message : error 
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

  if (error) {
    let errorMessage = "Failed to load website analysis";
    if (error instanceof Error) {
      errorMessage = error.message;
      if (errorMessage.includes("Rate limit exceeded")) {
        errorMessage = "Too many requests. Please try again later.";
      }
    } else if (typeof error === 'string') {
      errorMessage = error;
    } else if (error && error.message){
      errorMessage = error.message;
    }
    return (
      <div className="min-h-screen bg-[#F7FAFC] p-4">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {DEBUG ? (
              <div>
                <p>Failed to load website analysis:</p>
                <pre className="mt-2 p-2 bg-red-50 rounded text-sm overflow-auto">
                  {errorMessage}
                </pre>
              </div>
            ) : (
              errorMessage
            )}
          </AlertDescription>
        </Alert>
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
          <ChatInterface websiteId={websiteId} /> {/* Added websiteId */}
        </div>
      </div>
      {DEBUG && (
        <div className="mt-8 p-4 bg-gray-50 rounded-lg">
          <h3 className="text-sm font-semibold mb-2">Debug Information:</h3>
          <pre className="text-xs overflow-auto">
            {JSON.stringify(website, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}