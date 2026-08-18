import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

const title = "JSONLab · JSON 与 SQL 在线格式化工具";
const description =
  "免费在线格式化、压缩、转义和还原 JSON，并支持 MySQL 与 ClickHouse SQL。所有内容仅在浏览器本地处理。";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ??
    (host?.includes("localhost") ? "http" : "https");
  const imageUrl = host ? `${protocol}://${host}/og.png` : undefined;

  return {
    title,
    description,
    openGraph: imageUrl
      ? {
          title,
          description,
          type: "website",
          images: [{ url: imageUrl, width: 1536, height: 1024, alt: title }],
        }
      : undefined,
    twitter: imageUrl
      ? { card: "summary_large_image", title, description, images: [imageUrl] }
      : undefined,
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
