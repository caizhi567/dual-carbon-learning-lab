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
  title: "双碳学习与实践平台",
  description: "学习双碳知识，建立碳核算与碳汇项目，追溯计算过程并导出内部报告。",
  openGraph: {
    title: "双碳学习与实践平台",
    description: "双碳学习、专业计算、项目实践与数据管理",
    url: "/",
    siteName: "双碳学习与实践平台",
    locale: "zh_CN",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "双碳每日学习工作台" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "双碳学习与实践平台",
    description: "双碳学习、专业计算、项目实践与数据管理",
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
