import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito_Sans } from "next/font/google";
import "./globals.css";

const heading = Fraunces({ variable: "--font-heading", subsets: ["latin"], axes: ["SOFT", "opsz"] });
const body = Nunito_Sans({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Wanwan", template: "%s · Wanwan" },
  description: "Acompanhe seu plano alimentar, calorias e macros.",
  applicationName: "Wanwan",
  appleWebApp: { capable: true, title: "Wanwan", statusBarStyle: "default" },
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ecefe4" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1812" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // sem isto, env(safe-area-inset-*) vale 0 no iPhone
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${heading.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full">
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator && location.hostname!=='localhost'){navigator.serviceWorker.register('/sw.js')}`,
          }}
        />
      </body>
    </html>
  );
}
