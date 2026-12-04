import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FinSight — Modern Personal Banking & Financial Insights",
  description:
    "Unified banking dashboard for real-time account balances, transaction categorization, budgets, savings goals, and secure transfers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-inter antialiased">{children}</body>
    </html>
  );
}
