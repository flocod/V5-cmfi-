import { ThemeManager } from "@/app/components/ThemeManager";
import { RadioProvider } from "@/app/components/radio/RadioProvider";
import { SWRegister } from "@/app/components/SWRegister";
import { PushPrompt } from "@/app/components/PushPrompt";
import { JsonLd } from "@/app/components/JsonLd";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import "../styles/all.min.css";

import localFont from "next/font/local";
import { LOCALES, isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { alternatesFor, organizationJsonLd, websiteJsonLd } from "@/lib/seo";

const degularDisplay = localFont({
  src: [
    { path: "../../public/webfonts/degular/DegularDisplay-Thin.woff2", weight: "100", style: "normal" },
    { path: "../../public/webfonts/degular/DegularDisplay-ThinItalic.woff2", weight: "100", style: "italic" },

    { path: "../../public/webfonts/degular/DegularDisplay-Light.woff2", weight: "300", style: "normal" },
    { path: "../../public/webfonts/degular/DegularDisplay-LightItalic.woff2", weight: "300", style: "italic" },

    { path: "../../public/webfonts/degular/DegularDisplay-Regular.woff2", weight: "400", style: "normal" },
    { path: "../../public/webfonts/degular/DegularDisplay-RegularItalic.woff2", weight: "400", style: "italic" },

    { path: "../../public/webfonts/degular/DegularDisplay-Medium.woff2", weight: "500", style: "normal" },
    { path: "../../public/webfonts/degular/DegularDisplay-MediumItalic.woff2", weight: "500", style: "italic" },

    { path: "../../public/webfonts/degular/DegularDisplay-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "../../public/webfonts/degular/DegularDisplay-SemiBoldItalic.woff2", weight: "600", style: "italic" },

    { path: "../../public/webfonts/degular/DegularDisplay-Bold.woff2", weight: "700", style: "normal" },
    { path: "../../public/webfonts/degular/DegularDisplay-BoldItalic.woff2", weight: "700", style: "italic" },

    { path: "../../public/webfonts/degular/DegularDisplay-Black.woff2", weight: "900", style: "normal" },
    { path: "../../public/webfonts/degular/DegularDisplay-BlackItalic.woff2", weight: "900", style: "italic" },
  ],
  variable: "--degular-display",
  display: "swap",
});

const georgia = localFont({
  src: [
    { path: "../../public/webfonts/georgia/georgia.woff", weight: "400", style: "normal" },
    { path: "../../public/webfonts/georgia/georgiai.woff", weight: "400", style: "italic" },
    { path: "../../public/webfonts/georgia/georgiab.woff", weight: "700", style: "normal" },
    { path: "../../public/webfonts/georgia/georgiaz.woff", weight: "700", style: "italic" },
  ],
  variable: "--font-georgia",
  display: "swap",
});

const helvetica = localFont({
  src: [
    { path: "../../public/webfonts/helvetica/HelveticaNowVar.woff2", weight: "100 900", style: "normal" },
    { path: "../../public/webfonts/helvetica/HelveticaNowVar.woff", weight: "100 900", style: "normal" },
  ],
  variable: "--font-helvetica",
  display: "swap",
});

const graphikCompact = localFont({
  src: [
    { path: "../../public/webfonts/graphik/GraphikCompact-Regular-Web.woff2", weight: "400", style: "normal" },
    { path: "../../public/webfonts/graphik/GraphikCompact-Semibold-Web.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-graphik-compact",
  display: "swap",
});

const graphikCondensed = localFont({
  src: [
    { path: "../../public/webfonts/graphik/GraphikCondensed-Semibold-Web.woff2", weight: "600", style: "normal" },
    { path: "../../public/webfonts/graphik/GraphikCondensed-SemiboldItalic-Web.woff2", weight: "600", style: "italic" },
    { path: "../../public/webfonts/graphik/GraphikCondensed-Bold-Web.woff2", weight: "700", style: "normal" },
    { path: "../../public/webfonts/graphik/GraphikCondensed-BoldItalic-Web.woff2", weight: "700", style: "italic" },
  ],
  variable: "--font-graphik-condensed",
  display: "swap",
});

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const loc: Locale = isLocale(locale) ? locale : "fr";
  const dict = getDictionary(loc);
  return {
    metadataBase: new URL("https://cmfidouala.com"),
    title: {
      default: dict.meta.title,
      template: "%s | CMFI Douala",
    },
    description: dict.meta.description,
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      title: "CMFI Douala",
      statusBarStyle: "default",
    },
    icons: {
      icon: [
        { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    openGraph: {
      siteName: "CMFI Douala",
      type: "website",
      locale: locale === "en" ? "en_US" : "fr_FR",
      url: `https://cmfidouala.com/${locale}`,
      title: dict.meta.title,
      description: dict.meta.description,
      images: [
        {
          url: "/og-default.png",
          width: 1200,
          height: 630,
          alt: "CMFI Douala — La Province Spirituelle de Douala",
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: dict.meta.title,
      description: dict.meta.description,
      images: ["/og-default.png"],
    },
    alternates: alternatesFor(loc, ""),
  };
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale: Locale = rawLocale;

  return (
    <html lang={locale} suppressHydrationWarning>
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
        className={`${degularDisplay.variable} ${georgia.variable} ${helvetica.variable} ${graphikCompact.variable} ${graphikCondensed.variable} antialiased`}
      >
        <JsonLd
          data={{ '@context': 'https://schema.org', '@graph': [organizationJsonLd(), websiteJsonLd(locale)] }}
        />
        <ThemeManager>
          <RadioProvider locale={locale}>{children}</RadioProvider>
        </ThemeManager>
        <SWRegister />
        <PushPrompt locale={locale} />
      </body>
    </html>
  );
}
