"use client";

import { StatusPage } from "@/components/status-page";
import { Button } from "@/components/ui/button";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  return (
    <StatusPage
      eyebrow="500 · Application Error"
      title="Something went wrong"
      message={`An unexpected error interrupted this page. You can safely try again.${
        error.digest ? ` Reference: ${error.digest}` : ""
      }`}
    >
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </StatusPage>
  );
}
