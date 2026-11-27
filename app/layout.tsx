import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Nav from "@/components/nav";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "find-me — Lost & Found Campus Board",
    template: "%s · find-me",
  },
  description:
    "Report and claim lost and found items around campus: library, canteen, labs and more.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Nav />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">{children}</main>
        <footer className="border-t border-neutral-200 bg-white">
          <div className="mx-auto w-full max-w-5xl px-4 py-4 text-xs text-neutral-500 sm:px-6">
            find-me campus lost and found board · ICT 2308 Database Systems
          </div>
        </footer>
      </body>
    </html>
  );
}
