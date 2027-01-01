import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface ErrorBannerProps {
  title: string;
  message: string;
}

export function ErrorBanner({ title, message }: ErrorBannerProps) {
  return (
    <Alert className="border-primary/40 bg-zinc-900 text-zinc-200">
      <AlertCircle className="h-4 w-4 text-primary-soft" aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="text-zinc-300">{message}</AlertDescription>
    </Alert>
  );
}
