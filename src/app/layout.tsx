import type { Metadata } from "next";
import "./globals.css";

// Next entry: single client page. All UI lives in src/App.tsx (see AGENTS.md).
export const metadata: Metadata = {
  title: "AB Tagging Tool",
  description: "Internal aesthetic tagging tool for Art Blocks projects",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
