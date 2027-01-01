import type { Metadata } from "next";
import { StatusPage } from "@/components/status-page";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The requested page could not be found.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <StatusPage
      eyebrow="404 · Not Found"
      title="This page does not exist"
      message="The link may be outdated or the page may have moved."
    />
  );
}
