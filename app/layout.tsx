import { ThemeManager } from "@/app/components/ThemeManager";
import { RadioProvider } from "@/app/components/radio/RadioProvider";
import type { Metadata } from "next";
import "./globals.css";
import "./styles/all.min.css";

import localFont from "next/font/local";

const degularDisplay = localFont({
  src: [
    { path: "../public/webfonts/degular/DegularDisplay-Thin.woff2", weight: "100", style: "normal" },
    { path: "../public/webfonts/degular/DegularDisplay-ThinItalic.woff2", weight: "100", style: "italic" },

    { path: "../public/webfonts/degular/DegularDisplay-Light.woff2", weight: "300", style: "normal" },
    { path: "../public/webfonts/degular/DegularDisplay-LightItalic.woff2", weight: "300", style: "italic" },

    { path: "../public/webfonts/degular/DegularDisplay-Regular.woff2", weight: "400", style: "normal" },
    { path: "../public/webfonts/degular/DegularDisplay-RegularItalic.woff2", weight: "400", style: "italic" },

    { path: "../public/webfonts/degular/DegularDisplay-Medium.woff2", weight: "500", style: "normal" },
    { path: "../public/webfonts/degular/DegularDisplay-MediumItalic.woff2", weight: "500", style: "italic" },

    { path: "../public/webfonts/degular/DegularDisplay-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "../public/webfonts/degular/DegularDisplay-SemiBoldItalic.woff2", weight: "600", style: "italic" },

    { path: "../public/webfonts/degular/DegularDisplay-Bold.woff2", weight: "700", style: "normal" },
    { path: "../public/webfonts/degular/DegularDisplay-BoldItalic.woff2", weight: "700", style: "italic" },

    { path: "../public/webfonts/degular/DegularDisplay-Black.woff2", weight: "900", style: "normal" },
    { path: "../public/webfonts/degular/DegularDisplay-BlackItalic.woff2", weight: "900", style: "italic" },
  ],
  variable: "--degular-display",
  display: "swap",
});


const georgia = localFont({
  src: [
    {
      path: '../public/webfonts/georgia/georgia.woff',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../public/webfonts/georgia/georgiai.woff',
      weight: '400',
      style: 'italic',
    },
    {
      path: '../public/webfonts/georgia/georgiab.woff',
      weight: '700',
      style: 'normal',
    },
    {
      path: '../public/webfonts/georgia/georgiaz.woff',
      weight: '700',
      style: 'italic',
    },
  ],
  variable: '--font-georgia',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL("https://cmfidouala.com"),
  title: {
    default: "CMFI Douala | La Province Spirituelle de Douala",
    template: "%s | CMFI Douala",
  },
  description:
    "Toute l'actualité de la Communauté Missionnaire Chrétienne Internationale de Douala : cultes, croisades, programmes, témoignages et enseignements.",
  openGraph: {
    siteName: "CMFI Douala",
    type: "website",
    locale: "fr_FR",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        {/* Couleur de l'en-tête du navigateur : mise à jour par thème (clair/sombre) */}
        <meta name="theme-color" content="#ffffff" />
        {/* Applique le thème avant le premier paint (évite le flash clair/sombre) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=JSON.parse(localStorage.getItem('theme-storage')||'{}');var t=(s.state&&s.state.theme)||'system';var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.classList.add(d?'dark':'light');r.style.colorScheme=d?'dark':'light';var m=document.querySelector('meta[name="theme-color"]');if(!m){m=document.createElement('meta');m.setAttribute('name','theme-color');document.head.appendChild(m);}m.setAttribute('content',d?'#0a0a0a':'#ffffff');}catch(e){}})();`,
          }}
        />
      </head>
      <body
        className={`${degularDisplay.variable} ${georgia.variable} antialiased`}
      >
        <ThemeManager>
          <RadioProvider>{children}</RadioProvider>
        </ThemeManager>
      </body>
    </html>
  );
}


