import type { Website } from "@shared/schema";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ExternalLink, AlertCircle, Loader2 } from "lucide-react";

interface Props {
  website: Website;
}

export default function AnalysisView({ website }: Props) {
  if (website.status === "error") {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          {website.statusMessage || "An error occurred while analyzing the website"}
        </AlertDescription>
      </Alert>
    );
  }

  if (website.status === "pending") {
    return (
      <Alert>
        <Loader2 className="h-4 w-4 animate-spin mr-2" />
        <AlertDescription>
          {website.statusMessage || "Analysis in progress..."}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[#2D3748]">Analysis Results</CardTitle>
      </CardHeader>
      <CardContent>
        <Accordion type="single" collapsible className="space-y-4">
          {website.pages?.map((page, i) => (
            <AccordionItem key={i} value={`page-${i}`}>
              <AccordionTrigger className="text-[#2D3748]">
                {page.title}
              </AccordionTrigger>
              <AccordionContent className="space-y-4">
                <p className="text-[#4A5568]">{page.summary}</p>
                <div className="flex items-center gap-2">
                  <ExternalLink className="h-4 w-4 text-[#3182CE]" />
                  <a
                    href={page.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#3182CE] hover:underline"
                  >
                    View original page
                  </a>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </CardContent>
    </Card>
  );
}