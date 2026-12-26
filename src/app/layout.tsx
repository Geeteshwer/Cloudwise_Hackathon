import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "CloudWise — Cloud Infrastructure Intelligence & Cost Optimization Platform",
    template: "%s — CloudWise",
  },
  description:
    "Make smarter infrastructure decisions. Optimize every cloud resource with rule-based architecture advice, multi-model cost modeling, and elastic scaling simulation.",
};

/**
 * Tiny inline script to apply any saved color-scheme override before first paint,
 * preventing a flash of the wrong theme while keeping "light dark" (system) default.
 */
const colorSchemeInitScript = `try{var s=localStorage.getItem("color-scheme");var m=document.querySelector('meta[name="color-scheme"]');if(m&&(s==="light"||s==="dark")){m.content=s;}}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta
          name="color-scheme"
          content="light dark"
          suppressHydrationWarning
        />
        <script dangerouslySetInnerHTML={{ __html: colorSchemeInitScript }} />
      </head>
      <body className="min-h-full bg-background text-foreground">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
