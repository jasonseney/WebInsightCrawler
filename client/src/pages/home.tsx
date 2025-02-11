import { Card, CardContent } from "@/components/ui/card";
import UrlInput from "@/components/url-input";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F7FAFC] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-3xl">
        <h1 className="text-4xl font-bold text-[#1A202C] mb-4 text-center">
          Website Analyzer
        </h1>
        <p className="text-[#4A5568] text-center mb-8">
          Enter a URL to analyze and summarize website content with AI-powered insights
        </p>
        <Card>
          <CardContent className="pt-6">
            <UrlInput />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
