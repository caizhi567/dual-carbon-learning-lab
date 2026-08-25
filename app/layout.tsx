import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  metadataBase: new URL("https://dual-carbon-daily-lab.caizhi109.chatgpt.site"),
  title: "双碳每日学习工作台",
  description: "30天学习双碳知识，练习企业温室气体核算，并使用Word、Excel、PPT模板完成报告初稿。",
  openGraph: {
    title: "双碳每日学习工作台",
    description: "30天从基础到企业碳核算实操",
    url: "/",
    siteName: "双碳每日学习工作台",
    locale: "zh_CN",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "双碳每日学习工作台" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "双碳每日学习工作台",
    description: "30天从基础到企业碳核算实操",
    images: ["/og.png"],
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
