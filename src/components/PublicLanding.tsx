import { ArrowRight, Check } from 'lucide-react';
import { SignatureLogo } from './SignatureLogo';
import { SafeImage } from './SafeImage';
import { WORKSHEET_DEFINITIONS } from '../lib/worksheets';
import type { LandingContent } from '../types/database';
import type { LegalView } from './LegalPages';

interface PublicLandingProps {
  landingContent: LandingContent;
  isConfigured: boolean;
  onLogin: () => void;
  onRegister: () => void;
  onOpenLegal: (view: LegalView) => void;
}

const FEATURES = [
  {
    title: 'Six Interactive Career Worksheets',
    body: 'Complete every prompt, gap test, 90-day calendar, skill rating matrix, and weekly schedule inside a blank, private workspace with automatic saving and PDF exports.',
  },
  {
    title: 'Daily Execution & Focus Mode',
    body: 'Log unlimited daily tasks across deep work, learning, projects, sharing, and recovery. Pair each priority with a distraction-free Pomodoro timer.',
  },
  {
    title: '12-Month Project Shipping System',
    body: 'Turn plans into public artifacts with milestone tracking, repository links, live deployment URLs, feedback notes, and annual shipping calendars.',
  },
  {
    title: 'Honest Progress & Streaks',
    body: 'Every chart, heatmap, level, and achievement is calculated strictly from your real recorded activity—never from fabricated numbers or vanity scores.',
  },
];

const AUDIENCES = [
  'Students moving from coursework to verifiable, real-world proof',
  'Aspiring developers and engineers breaking out of passive tutorial loops',
  'Creators and early-career professionals sharpening a rare skill combination',
  'Career switchers structuring a disciplined 90-day and 12-month transition',
];

export function PublicLanding({
  landingContent,
  isConfigured,
  onLogin,
  onRegister,
  onOpenLegal,
}: PublicLandingProps) {
  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F3ED] flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#0B0B0B]/92 backdrop-blur-md border-b hairline-gold">
        <div className="max-w-7xl mx-auto px-6 h-[72px] flex items-center justify-between gap-8">
          <a href="#top" className="whitespace-nowrap shrink-0">
            <SignatureLogo size={32} showWordmark />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#A5A5A5]">
            <a href="#method" className="hover:text-[#F5F3ED] transition-colors whitespace-nowrap shrink-0">
              Method
            </a>
            <a href="#worksheets" className="hover:text-[#F5F3ED] transition-colors whitespace-nowrap shrink-0">
              Worksheets
            </a>
            <a href="#platform" className="hover:text-[#F5F3ED] transition-colors whitespace-nowrap shrink-0">
              Platform
            </a>
            <button
              type="button"
              onClick={() => onOpenLegal('setup')}
              className="hover:text-[#F5F3ED] transition-colors whitespace-nowrap shrink-0"
            >
              Setup
            </button>
            <button
              type="button"
              onClick={onLogin}
              className="text-[#F0D98A] hover:text-[#F5F3ED] transition-colors whitespace-nowrap shrink-0"
            >
              Log In
            </button>
          </nav>

          <button
            type="button"
            onClick={onRegister}
            className="px-5 py-2.5 text-sm font-medium bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] transition-colors whitespace-nowrap shrink-0"
          >
            Create Account
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {landingContent.announcement && (
          <div className="bg-[#151515] border-b hairline-gold py-2.5 px-6 text-center text-xs text-[#F0D98A]">
            {landingContent.announcement}
          </div>
        )}

        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs tracking-[0.16em] text-[#D4AF37] mb-5">
                Public Career-Building Platform
              </p>
              <h1 className="text-[clamp(2.5rem,4.4vw,4rem)] leading-[1.06] font-medium text-[#F5F3ED] max-w-xl">
                {landingContent.headline}
              </h1>
              <p className="mt-6 text-base leading-[1.7] text-[#A5A5A5] max-w-xl">
                {landingContent.subheadline}
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onRegister}
                  className="px-7 py-3.5 text-sm font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  Start Your Buildbook
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onLogin}
                  className="px-6 py-3.5 text-sm font-medium text-[#F5F3ED] border hairline-gold hover:border-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
                >
                  Sign In to Workspace
                </button>
              </div>

              {!isConfigured && (
                <p className="mt-6 text-xs text-[#A5A5A5]">
                  Supabase backend credentials are not yet configured in this environment.{' '}
                  <button
                    type="button"
                    onClick={() => onOpenLegal('setup')}
                    className="text-[#D4AF37] hover:text-[#F0D98A] underline underline-offset-4"
                  >
                    Read setup instructions
                  </button>
                  .
                </p>
              )}
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full overflow-hidden border hairline-gold bg-[#151515]">
                <SafeImage
                  src="/src/assets/images/hero_buildbook_desk_1798024801084.jpg"
                  alt="Matte black linen-bound workbook resting with a brushed brass fountain pen on a dark stone desk"
                  fallbackTitle="The S Buildbook"
                  className="w-full h-full min-h-[320px] lg:min-h-[460px] object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width quiet rhythm strip below hero */}
          <div className="mt-16 pt-8 border-t hairline-gold grid grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
            <div>
              <p className="font-mono tabular-nums text-2xl text-[#F0D98A]">06</p>
              <p className="mt-1 text-[#A5A5A5]">Structured Career Worksheets</p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-2xl text-[#F0D98A]">90 Days</p>
              <p className="mt-1 text-[#A5A5A5]">Focused Proof Sprint System</p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-2xl text-[#F0D98A]">12 Months</p>
              <p className="mt-1 text-[#A5A5A5]">Project Shipping Calendar</p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-2xl text-[#F0D98A]">Private</p>
              <p className="mt-1 text-[#A5A5A5]">Row-Level Isolated Workspaces</p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="method" className="border-t hairline-gold bg-[#111111] py-20 lg:py-24">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-xs tracking-[0.16em] text-[#D4AF37] mb-3">How The System Works</p>
              <h2 className="text-[clamp(2rem,3.4vw,3rem)] font-medium leading-[1.1]">
                From market clarity to shipped proof.
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-[#A5A5A5]">
                Every account receives a clean, private workspace connecting long-term thinking with daily
                execution—no templates prefilled with someone else&apos;s goals.
              </p>
            </div>

            <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-7 divide-y divide-[#232323] border-y hairline-gold">
                {[
                  ['01', 'Understand demand', 'Log real job postings, recurring expectations, and honest self-reflection.'],
                  ['02', 'Isolate leverage gaps', 'Test each skill against solo execution and diagnose the root cause.'],
                  ['03', 'Plan 90 days of proof', 'Replace passive tutorial loops with concrete, verifiable build outputs.'],
                  ['04', 'Build your combination', 'Inventory abilities and intersect technical craft with domain perspective.'],
                  ['05', 'Ship twelve real projects', 'Track monthly deadlines, repositories, live URLs, and public build logs.'],
                  ['06', 'Execute a sustainable week', 'Protect deep work and recovery inside a repeatable Monday–Sunday rhythm.'],
                ].map(([num, title, desc]) => (
                  <div key={num} className="py-5 grid grid-cols-12 gap-4 items-baseline">
                    <span className="col-span-2 sm:col-span-1 font-mono tabular-nums text-xs text-[#D4AF37]">
                      {num}
                    </span>
                    <h3 className="col-span-10 sm:col-span-4 text-xl font-medium text-[#F5F3ED]">
                      {title}
                    </h3>
                    <p className="col-span-12 sm:col-span-7 text-sm leading-relaxed text-[#A5A5A5]">
                      {desc}
                    </p>
                  </div>
                ))}
              </div>
              <div className="lg:col-span-5 flex">
                <div className="w-full overflow-hidden border hairline-gold bg-[#151515]">
                  <SafeImage
                    src="/src/assets/images/worksheets_flatlay_1798024799557.jpg"
                    alt="Dark matte drafting sheets with metallic gold grid lines and brass pencil"
                    fallbackTitle="Six Structured Worksheets"
                    className="w-full h-full min-h-[300px] object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Six-Step Worksheet Sequence */}
        <section id="worksheets" className="max-w-7xl mx-auto px-6 py-20 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs tracking-[0.16em] text-[#D4AF37] mb-3">Six-Step Journey</p>
              <h2 className="text-[clamp(2rem,3.4vw,3rem)] font-medium leading-[1.1]">
                The six Buildbook worksheets.
              </h2>
            </div>
            <p className="text-sm text-[#A5A5A5] max-w-md leading-relaxed">
              Every worksheet starts completely blank inside your personal account, autosaves as you work,
              and exports cleanly to print-ready PDF.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
            {WORKSHEET_DEFINITIONS.map((ws) => (
              <article key={ws.id} className="border-t hairline-gold pt-6 flex flex-col">
                <div className="flex items-center gap-2 text-xs text-[#D4AF37] font-mono tabular-nums">
                  <span>Worksheet 0{ws.number}</span>
                  <span aria-hidden="true" className="text-[#A5A5A5]/40">·</span>
                  <span className="text-[#A5A5A5] font-sans">{ws.sections.length} sections</span>
                </div>
                <h3 className="mt-3 text-2xl font-medium text-[#F5F3ED]">{ws.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A5A5A5] flex-1">
                  {ws.description}
                </p>
                <div className="mt-4 pt-4 border-t border-[#1F1F1F] text-xs text-[#A5A5A5]">
                  {ws.sections.map((s) => s.title).join(' · ')}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Platform Feature Overview */}
        <section id="platform" className="border-t hairline-gold bg-[#111111] py-20 lg:py-24">
          <div className="max-w-7xl mx-auto px-6 space-y-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-6 overflow-hidden border hairline-gold bg-[#151515]">
                <SafeImage
                  src="/src/assets/images/focus_sanctuary_1798024800887.jpg"
                  alt="Minimalist matte black deep-work study room with warm brass lamp"
                  fallbackTitle="Focus Mode Sanctuary"
                  className="w-full h-full min-h-[280px] object-cover"
                />
              </div>
              <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                <p className="text-xs tracking-[0.16em] text-[#D4AF37]">Inside Your Workspace</p>
                <h2 className="text-[clamp(1.9rem,3.2vw,2.75rem)] font-medium leading-[1.12]">
                  Designed for quiet execution, not dashboard noise.
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                  {FEATURES.map((feat) => (
                    <div key={feat.title} className="space-y-1.5">
                      <h3 className="text-lg font-medium text-[#F5F3ED]">{feat.title}</h3>
                      <p className="text-sm leading-relaxed text-[#A5A5A5]">{feat.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch pt-6 border-t hairline-gold">
              <div className="lg:col-span-7 flex flex-col justify-center">
                <p className="text-xs tracking-[0.16em] text-[#D4AF37] mb-3">Who It Is Built For</p>
                <h2 className="text-[clamp(1.9rem,3.2vw,2.75rem)] font-medium leading-[1.12] max-w-xl">
                  Built for students, engineers, and early-career builders ready to ship.
                </h2>
                <ul className="mt-8 space-y-3.5 text-[15px] text-[#D6D3CB]">
                  {AUDIENCES.map((line) => (
                    <li key={line} className="flex items-start gap-3">
                      <Check className="w-4 h-4 text-[#D4AF37] shrink-0 mt-1" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-10 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={onRegister}
                    className="px-7 py-3.5 text-sm font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    Create Free Account
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onLogin}
                    className="text-sm text-[#A5A5A5] hover:text-[#F5F3ED] transition-colors whitespace-nowrap shrink-0"
                  >
                    Already have an account? Log in
                  </button>
                </div>
              </div>
              <div className="lg:col-span-5 overflow-hidden border hairline-gold bg-[#151515]">
                <SafeImage
                  src="/src/assets/images/shipping_artifact_1798024798760.jpg"
                  alt="Matte black laptop beside leather journal and ceramic espresso cup"
                  fallbackTitle="12 Months of Shipping"
                  className="w-full h-full min-h-[280px] object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t hairline-gold bg-[#0B0B0B] py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <SignatureLogo size={26} showWordmark />
            <p className="text-xs text-[#A5A5A5]">
              Private workspaces powered by Supabase PostgreSQL &amp; Row Level Security.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-[#A5A5A5]">
            <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-[#F5F3ED] transition-colors">
              Privacy Policy
            </button>
            <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-[#F5F3ED] transition-colors">
              Terms of Service
            </button>
            <button type="button" onClick={() => onOpenLegal('contact')} className="hover:text-[#F5F3ED] transition-colors">
              Contact
            </button>
            <button type="button" onClick={() => onOpenLegal('setup')} className="hover:text-[#D4AF37] transition-colors">
              Setup Guide
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
