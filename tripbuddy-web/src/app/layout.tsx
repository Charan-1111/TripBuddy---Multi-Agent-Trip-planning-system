import type { Metadata } from "next";
import "./globals.css";
import "./tripbuddy-refactor.css";
import "./travel-studio.css";

export const metadata: Metadata = {
  title: "TripBuddy — Craft Trips Worth Remembering",
  description:
    "Discover destinations and build memorable trips with TripBuddy's AI travel studio.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="light" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
