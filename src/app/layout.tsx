import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "GolfGives — Play Golf. Win Prizes. Change Lives.",
  description:
    "Subscribe, enter your golf scores, compete in monthly prize draws, and support charities you care about. A modern platform where every round counts.",
  keywords: ["golf", "charity", "subscription", "prize draw", "stableford"],
  openGraph: {
    title: "GolfGives — Play Golf. Win Prizes. Change Lives.",
    description:
      "A subscription platform combining golf performance tracking, monthly prize draws, and charitable giving.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
