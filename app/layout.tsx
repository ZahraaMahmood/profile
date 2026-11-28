import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://zahraa-mahmood.vercel.app"),
  title: "Zahraa Mahmood | Engineering Park",
  description:
    "Explore Zahraa Mahmood’s backend and AWS work and try an interactive AI exhibit in a Three.js theme park.",
  openGraph: {
    title: "Zahraa Mahmood | Engineering Park",
    description: "Take the tram through backend systems, AWS infrastructure, and an interactive AI exhibit.",
    type: "website",
    url: "https://zahraa-mahmood.vercel.app",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
