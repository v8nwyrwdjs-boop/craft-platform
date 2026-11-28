import type { Metadata } from "next";
import { siteMetadata, siteViewport } from "@/lib/site-metadata";
import "../v2.css";
import "../console.css";

export const metadata: Metadata = {
  ...siteMetadata,
  title: { default: "Панель команды", template: "%s | Панель CRAFT" },
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};
export const viewport = siteViewport;

/** Корневой макет консоли: без 3D-фона и маркетинговой шапки, стили те же, что у сайта. Закрыта от поисковиков в любом окружении. */
export default function ConsoleRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <head>
        <link rel="preload" href="/fonts/geologica-cyrillic.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/onest-cyrillic.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
