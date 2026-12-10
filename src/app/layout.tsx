import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { Shell } from "@/components/Shell";
import { Toaster } from "@/components/ui/sonner";

// PromptArmor sets GT America, a licensed face; Inter is the closest open one.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ClearPath Review — marketing compliance workflow",
  description: "Intake, automated pre-screen, risk-based routing and audit trail for marketing compliance review.",
};

export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <StoreProvider>
          <Shell>{children}</Shell>
          <Toaster position="top-center" />
        </StoreProvider>
      </body>
    </html>
  );
}
