import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BuildTogether — Team workspace",
  description: "A calm, focused workspace for teams to plan work and make progress."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}