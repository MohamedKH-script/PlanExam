import type { Metadata, Viewport } from "next";
import { Geist, Instrument_Sans } from "next/font/google";
import "./globals.css";

const geist = Geist({
    subsets: ["latin"],
    variable: "--font-geist",
    display: "swap",
});

const instrument = Instrument_Sans({
    subsets: ["latin"],
    variable: "--font-instrument",
    display: "swap",
});

export const metadata: Metadata = {
    title: "PlanExam — Revision planner",
    description:
        "Describe your exams and PlanExam builds your revision plan.",
};

export const viewport: Viewport = {
    themeColor: "#e6eff2",
};

export default function RootLayout({
                                       children,
                                   }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en" className={`${geist.variable} ${instrument.variable}`}>
        <body className="bg-canvas text-ink">{children}</body>
        </html>
    );
}