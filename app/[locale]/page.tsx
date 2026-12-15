import React from 'react';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { Hero } from '@/app/components/blog/Hero';
import { BreakingNews } from '@/app/components/blog/BreakingNews';
import { SectionHeader } from '@/app/components/blog/SectionHeader';
import { StandardCard, VideoCard, OverlayCard, UrgentCard } from '@/app/components/blog/Cards';
import { DepartmentPills } from '@/app/components/blog/DepartementPills';
import {
  SELECTION_DATA,
  VIDEO_DATA,
  YOUTH_MINISTRY_DATA,
  DEPARTMENTS,
  COMPILATIONS_DATA,
  TESTIMONIALS_DATA,
  HEALTH_DATA,
  URGENT_DATA,
  HERO_DATA,
  TICKER_DATA,
} from '@/lib/constants';
import {
  GhostPost,
  GhostTag,
  absoluteImage,
  getFeaturedPost,
  getPosts,
  getLatestPostByTag,
  getTags,
  postToNewsItem,
  postToTickerItem,
  postToVideoItem,
  stripHtml,
  tagToCompilationItem,
} from '@/lib/ghost';
import { isLocale, localePath, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { localizeListsMeta } from '@/lib/localize';

/** Requête Ghost avec repli sur le contenu de démonstration du repo. */
async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

const EXCLUDED_TAG_SLUGS = new Set(['videos', 'selection', 'en-continue', 'sante', 'temoignages', 'mouvementdesjeunes']);

export default async function App({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  const locale: Locale = isLocale(rawLocale) ? rawLocale : 'fr';
  const dict = getDictionary(locale);

  const [heroPost, latest, selectionPosts, videoPosts, youthPosts, testimonialPosts, healthPosts, tags] =
    await Promise.all([
      safe<GhostPost | null>(() => getFeaturedPost(), null),
      safe<GhostPost[]>(() => getPosts({ limit: 6 }).then((r) => r.posts), []),
      safe<GhostPost[]>(() => getPosts({ limit: 3, filter: 'tag:selection' }).then((r) => r.posts), []),
      safe<GhostPost[]>(() => getPosts({ limit: 3, filter: 'tag:videos' }).then((r) => r.posts), []),
      safe<GhostPost[]>(() => getPosts({ limit: 3, filter: 'tag:mouvementdesjeunes' }).then((r) => r.posts), []),
      safe<GhostPost[]>(() => getPosts({ limit: 3, filter: 'tag:temoignages' }).then((r) => r.posts), []),
      safe<GhostPost[]>(() => getPosts({ limit: 3, filter: 'tag:sante' }).then((r) => r.posts), []),
      safe<GhostTag[]>(() => getTags(30), []),
    ]);

  // Traduction automatique fr → en des titres/extraits affichés (lot unique, mis en cache)
  const [heroL, latestL, selectionL, videoL, youthL, testimonialL, healthL] = await localizeListsMeta(
    [heroPost ? [heroPost] : [], latest, selectionPosts, videoPosts, youthPosts, testimonialPosts, healthPosts],
    locale,
  );
  const heroPostL = heroL[0] ?? null;

  const hero = heroPostL
    ? {
        title: heroPostL.title,
        description: stripHtml(heroPostL.custom_excerpt || heroPostL.excerpt),
        image: absoluteImage(heroPostL.feature_image) || '/logo.svg',
        tag: dict.home.featuredTag,
        href: `/${locale}/article/${heroPostL.slug}`,
      }
    : { ...HERO_DATA, tag: dict.home.featuredTag, href: '#' };

  // Ghost joignable ? Si oui, on n'affiche JAMAIS le contenu de démo : les sections
  // sans article tagué sont masquées. Le repli démo ne sert que si l'API est injoignable.
  const ghostOnline = latestL.length > 0;

  const tickerItems = ghostOnline ? latestL.slice(0, 5).map((p) => postToTickerItem(p, locale)) : TICKER_DATA;
  const selection = selectionL.length
    ? selectionL.map((p) => postToNewsItem(p, locale))
    : ghostOnline
      ? latestL.slice(0, 3).map((p) => postToNewsItem(p, locale))
      : SELECTION_DATA;
  const videos = videoL.length ? videoL.map((p) => postToVideoItem(p, locale)) : ghostOnline ? [] : VIDEO_DATA;
  const youth = youthL.length ? youthL.map((p) => postToNewsItem(p, locale)) : ghostOnline ? [] : YOUTH_MINISTRY_DATA;
  const testimonials = testimonialL.length
    ? testimonialL.map((p) => postToNewsItem(p, locale))
    : ghostOnline
      ? []
      : TESTIMONIALS_DATA;
  const health = healthL.length ? healthL.map((p) => postToNewsItem(p, locale)) : ghostOnline ? [] : HEALTH_DATA;

  const publicTags = tags.filter((t) => !EXCLUDED_TAG_SLUGS.has(t.slug));
  const compilationTags = publicTags
    .filter((t) => (t.count?.posts ?? 0) >= 2)
    .sort((a, b) => (b.count?.posts ?? 0) - (a.count?.posts ?? 0))
    .slice(0, 3);
  const compilationLatestPosts = await Promise.all(compilationTags.map((t) => getLatestPostByTag(t.slug)));
  const compilations = compilationTags.length
    ? compilationTags.map((t, i) => tagToCompilationItem(t, compilationLatestPosts[i]?.feature_image, locale))
    : ghostOnline
      ? []
      : COMPILATIONS_DATA;
  const departments = publicTags.length
    ? publicTags.slice(0, 10).map((t) => ({ name: t.name, href: `/${locale}/rubrique/${t.slug}` }))
    : ghostOnline
      ? []
      : DEPARTMENTS.map((name) => ({ name }));

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header locale={locale} />

      <main className="grow">
        {/* Hero Section */}
        <Hero {...hero} />

        {/* Ticker */}
        <BreakingNews items={tickerItems} label={dict.ticker.label} />

        {/* Notre Selection */}
        <section className="container mx-auto px-4 py-8 md:py-12">
          <h2 className="text-3xl font-serif font-bold mb-6 text-gray-900 dark:text-gray-100">{dict.home.selection}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {selection.map((item) => (
              <StandardCard key={item.id} item={item} />
            ))}
          </div>
        </section>

        {/* A Voir (Videos) */}
        {videos.length > 0 && (
          <section className="bg-gray-50 dark:bg-neutral-900/60 py-8 md:py-12">
            <div className="container mx-auto px-4">
              <SectionHeader title={dict.home.watch} href={`/${locale}/rubrique/videos`} />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {videos.map((item) => (
                  <VideoCard key={item.id} item={item} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Ministère des Jeunes */}
        <section className="container mx-auto px-4 py-8 md:py-12">
          <SectionHeader title={dict.home.youth} href={`/${locale}/rubrique/mouvementdesjeunes`} />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {youth.map((item) => (
              <StandardCard key={item.id} item={item} />
            ))}
          </div>

          {departments.length > 0 && (
            <div id="departements" className="scroll-mt-20 bg-blue-50 dark:bg-neutral-900 p-6 rounded-lg mt-8">
              <h3 className="text-sm uppercase text-gray-500 dark:text-gray-400 font-semibold mb-4">{dict.home.moreByDepartment}</h3>
              <DepartmentPills departments={departments} />
            </div>
          )}
        </section>

        {/* Nos Compilations */}
        {compilations.length > 0 && (
          <section id="compilations" className="scroll-mt-20 container mx-auto px-4 py-8 md:py-12">
            <SectionHeader title={dict.home.compilations} href="#" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {compilations.map((item) => (
                <OverlayCard key={item.id} item={item} type="compilation" locale={locale} />
              ))}
            </div>
          </section>
        )}

        {/* Nos Témoignages */}
        {testimonials.length > 0 && (
          <section className="container mx-auto px-4 py-8 md:py-12">
            <SectionHeader title={dict.home.testimonials} href={`/${locale}/rubrique/temoignages`} />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((item) => (
                <OverlayCard key={item.id} item={item} type="testimonial" />
              ))}
            </div>
          </section>
        )}

        {/* Santé */}
        {health.length > 0 && (
          <section className="container mx-auto px-4 py-8 md:py-12">
            <SectionHeader title={dict.home.health} href={`/${locale}/rubrique/sante`} />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {health.map((item) => (
                <StandardCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        )}

        {/* Urgent Footer Grid — désactivé pour l'instant : les 3 cartes pointent vers des pages
            qui n'existent pas encore. À réactiver quand les pages/articles correspondants seront créés.
        <section className="container mx-auto px-4 py-8 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {URGENT_DATA.map((item) => (
              <UrgentCard key={item.id} item={item} />
            ))}
          </div>
        </section>
        */}
      </main>

      <Footer locale={locale} />
    </div>
  );
}
