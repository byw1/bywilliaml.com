import type { Metadata } from "next";
import { Caveat, Poppins } from "next/font/google";
import { Ambience } from "@/components/ui/ambience";
import { PageTurnListener } from "@/components/ui/page-turn";
import { SoundToggle } from "@/components/ui/sound-toggle";
import "./globals.css";

// Downloaded at build time and served from this domain, so text never waits on
// Google. Caveat is only used by the handwriting, so it isn't preloaded.
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
});
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", preload: false });

const title = "William Lee";
const description = "What I'm building, what I'm writing, and where to find me.";

export const metadata: Metadata = {
  metadataBase: new URL("https://bywilliaml.com"),
  title,
  description,
  openGraph: { title, description, url: "/", siteName: "William Lee", type: "website" },
  twitter: { card: "summary_large_image", creator: "@bywilliaml" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`h-full antialiased ${poppins.variable} ${caveat.variable}`}>
      <body className="relative min-h-full flex flex-col font-sans overflow-x-hidden">
        {children}
        <SoundToggle />
        <Ambience />
        <PageTurnListener />
      </body>
    </html>
  );
}
