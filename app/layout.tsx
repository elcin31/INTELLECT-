import "@fontsource-variable/golos-text";
import "@fontsource-variable/literata";
import "./styles.css";
export const metadata = {
  title: "INTELLECT",
  description: "Read. Think. Connect. Grow.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/mark.svg", apple: "/icon192.png" },
  appleWebApp: { capable: true },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#294438",
  viewportFit: "cover",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <link
          rel="preload"
          as="image"
          href="/arcadia.webp"
          fetchPriority="high"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
