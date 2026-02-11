import React from 'react';
import { Header } from './components/blog/Header';
import { Footer } from './components/blog/Footer';
import { Hero } from './components/blog/Hero';
import { BreakingNews } from './components/blog/BreakingNews';
import { SectionHeader } from './components/blog/SectionHeader';
import { StandardCard, VideoCard, OverlayCard, UrgentCard } from './components/blog/Cards';
import { DepartmentPills } from './components/blog/DepartementPills';
import {
  SELECTION_DATA,
  VIDEO_DATA,
  YOUTH_MINISTRY_DATA,
  DEPARTMENTS,
  COMPILATIONS_DATA,
  TESTIMONIALS_DATA,
  HEALTH_DATA,
  URGENT_DATA
} from '@/lib/constants';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />

      <main className="grow">
        {/* Hero Section */}
        <Hero />

        {/* Ticker */}
        <BreakingNews />

        {/* Notre Selection */}
        <section className="container mx-auto px-4 py-8 md:py-12">
          <h2 className="text-3xl font-serif font-bold mb-6 text-gray-900">Notre Selection</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {SELECTION_DATA.map((item) => (
              <StandardCard key={item.id} item={item} />
            ))}
          </div>
        </section>

        {/* A Voir (Videos) */}
        <section className="bg-gray-50 py-8 md:py-12">
          <div className="container mx-auto px-4">
            <SectionHeader title="À voir" href="#" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {VIDEO_DATA.map((item) => (
                <VideoCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        </section>

        {/* Ministère des Jeunes */}
        <section className="container mx-auto px-4 py-8 md:py-12">
          <SectionHeader title="Ministère des jeunes" href="#" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {YOUTH_MINISTRY_DATA.map((item) => (
              <StandardCard key={item.id} item={item} />
            ))}
          </div>

          <div className="bg-blue-50 p-6 rounded-lg mt-8">
            <h3 className="text-sm uppercase text-gray-500 font-semibold mb-4">Plus d&apos;actualité par département</h3>
            <DepartmentPills departments={DEPARTMENTS} />
          </div>
        </section>

        {/* Nos Compilations */}
        <section className="container mx-auto px-4 py-8 md:py-12">
          <SectionHeader title="Nos Compilations" href="#" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {COMPILATIONS_DATA.map((item) => (
              <OverlayCard key={item.id} item={item} type="compilation" />
            ))}
          </div>
        </section>

        {/* Nos Témoignages */}
        <section className="container mx-auto px-4 py-8 md:py-12">
          <SectionHeader title="Nos témoignages" href="#" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS_DATA.map((item) => (
              <OverlayCard key={item.id} item={item} type="testimonial" />
            ))}
          </div>
        </section>

        {/* Santé */}
        <section className="container mx-auto px-4 py-8 md:py-12">
          <SectionHeader title="Santé" href="#" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HEALTH_DATA.map((item) => (
              <StandardCard key={item.id} item={item} />
            ))}
          </div>
        </section>

        {/* Urgent Footer Grid */}
        <section className="container mx-auto px-4 py-8 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {URGENT_DATA.map((item) => (
              <UrgentCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}