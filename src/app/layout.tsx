import type { Metadata } from "next";
import { Sora, Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";

const sora = Sora({ subsets: ["latin"], variable: "--font-sora", weight: ["500", "600", "700"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], variable: "--font-mono", weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "UniTrade — For JIIT Noida",
  description: "The private campus marketplace for verified JIIT Noida students.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sora.variable} ${inter.variable} ${plexMono.variable}`}>
      <body>
        {children}
        <Toaster position="bottom-center" toastOptions={{
          style: { background: "#1B2A4A", color: "#F7F6F2", borderRadius: "9999px", fontSize: "14px" },
        }} />
      </body>
    </html>
  );
}
