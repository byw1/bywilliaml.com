import type { Metadata } from "next";
import { SoundToggle } from "@/components/ui/sound-toggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "William L",
  description: "Personal site & links",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans overflow-x-hidden">
        {children}
        <SoundToggle />
      </body>
    </html>
  );
}
