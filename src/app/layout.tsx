import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { CareerStoreProvider } from "@/components/providers/career-store-provider";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { getInitialAuthToken } from "@/lib/auth-server";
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
  title: "Career Finder — Multi-Tenant Resume Builder & Job Discovery SaaS",
  description:
    "Fast, realtime multi-tenant workspace for tailoring resumes, discovering high-match roles, and tracking applications.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialToken = await getInitialAuthToken();

  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ThemeProvider>
          <CareerStoreProvider initialToken={initialToken}>
            <WorkspaceShell>{children}</WorkspaceShell>
          </CareerStoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
