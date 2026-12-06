import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.workcontext.me"),
  title: {
    default: "WorkContext — carry the work between sessions",
    template: "%s · WorkContext",
  },
  description:
    "An open-source project exploring portable, human-reviewed handoffs for AI-assisted coding work.",
  applicationName: "WorkContext",
  openGraph: {
    title: "WorkContext — carry the work between sessions",
    description:
      "Portable, human-reviewed context handoffs for AI-assisted coding work.",
    url: "https://www.workcontext.me/",
    siteName: "WorkContext",
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "WorkContext — carry the work between coding sessions.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "WorkContext — carry the work between sessions",
    description:
      "Portable, human-reviewed context handoffs for AI-assisted coding work.",
    images: ["/opengraph-image"],
  },
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#0a0c0a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
