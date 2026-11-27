import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "SAMORA Social Command Center", description: "A focused workspace for planning, reviewing and measuring SAMORA social content." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}