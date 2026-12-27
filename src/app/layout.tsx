
import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import AuthGate from "@/components/auth-gate";
import { YearProvider } from "@/contexts/year-context";

export const metadata: Metadata = {
  title: "Facebook Dashboard",
  description: "Dashboard for your Google Sheet data.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Baloo+Da+2:wght@600;800&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body antialiased h-full">
        <YearProvider>
            <AuthGate>{children}</AuthGate>
        </YearProvider>
        <Toaster />
      </body>
    </html>
  );
}
