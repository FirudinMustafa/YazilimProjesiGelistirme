import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Beton Hacmi Hesaplama | Yazılım Geliştirme Projesi",
  description:
    "Beton hacmi hesaplama algoritması prototipi — en, boy, kalınlık ve fire oranı ile net/fire dahil hacim hesabı.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
