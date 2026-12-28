import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  Layers,
  Menu,
  MessageSquare,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo.tsx';
import { IndustryIcon } from '../components/IndustryIcon.tsx';
import { INDUSTRIES, type IndustryId } from '../shared/industries.ts';

interface HomePageProps {
  onOpenAuth: (mode: 'signin' | 'signup', targetIndustryId?: IndustryId) => void;
}

type LegalModalType = 'privacy' | 'terms' | 'contact' | null;

const HERO_IMAGE = '/src/assets/images/hero_sohamai_network_1797851875567.jpg';
const ABOUT_IMAGE = '/src/assets/images/about_unified_workspace_1797851874182.jpg';
const ROBOTICS_IMAGE = '/src/assets/images/workspace_robotics_showcase_1797851875813.jpg';
const HOSPITALITY_IMAGE = '/src/assets/images/workspace_hospitality_showcase_1797851877232.jpg';

export const HomePage: React.FC<HomePageProps> = ({ onOpenAuth }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState('');

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactEmail.includes('@') || contactMessage.trim().length < 8) {
      setContactError('Please enter a valid email address and a brief message.');
      return;
    }
    setContactError('');
    setContactSubmitted(true);
  };

  return (
    <div id="home" className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Navigation Bar — strict 3-zone top bar contract */}
      <header className="sticky top-0 z-40 glass-panel border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a href="#home" className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] rounded-md">
            <BrandLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]">
            <a href="#home" className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0">
              Home
            </a>
            <a href="#industries" className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0">
              Industries
            </a>
            <a href="#features" className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#about" className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0">
              About
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('signin')}
              className="px-3.5 py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-5 py-4 space-y-3">
            <div className="flex flex-col space-y-2 text-sm font-medium text-[var(--text-secondary)]">
              <a href="#home" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[var(--text-primary)]">
                Home
              </a>
              <a href="#industries" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[var(--text-primary)]">
                Industries
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[var(--text-primary)]">
                Features
              </a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[var(--text-primary)]">
                About
              </a>
            </div>
            <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('signin');
                }}
                className="flex-1 py-2.5 text-sm font-medium rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('signup');
                }}
                className="flex-1 py-2.5 text-sm font-medium rounded-lg bg-[var(--accent-blue)] text-white cursor-pointer"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[var(--accent-cyan)] tracking-wide">
                Multi-Industry AI Platform
              </p>
              <h1
                className="mt-4 font-display font-bold tracking-tight text-[var(--text-primary)] leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', textWrap: 'balance' }}
              >
                One AI Platform. Endless Industry Possibilities.
              </h1>
              <p className="mt-5 text-base sm:text-lg leading-relaxed text-[var(--text-secondary)] max-w-xl">
                Empowering industries with intelligent AI assistants designed to simplify workflows,
                enhance productivity and transform the way organizations work.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#industries"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-lg border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Industries
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[#080e1d]">
                <img
                  src={HERO_IMAGE}
                  alt="SohamAI central intelligence hub connecting 18 specialized industry nodes"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080e1d]/75 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between text-xs text-[#eaf0ff]/90">
                  <span>18 Dedicated Workspaces</span>
                  <span aria-hidden="true">·</span>
                  <span>Isolated Organization Data</span>
                  <span aria-hidden="true">·</span>
                  <span>Document Retrieval</span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Platform Highlights Strip */}
          <div className="mt-12 pt-8 border-t border-[var(--border-subtle)] grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tabular-nums">
                18
              </div>
              <div className="mt-1 text-sm text-[var(--text-secondary)]">Industry Solutions</div>
            </div>
            <div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                One
              </div>
              <div className="mt-1 text-sm text-[var(--text-secondary)]">Unified AI Platform</div>
            </div>
            <div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                Guided
              </div>
              <div className="mt-1 text-sm text-[var(--text-secondary)]">Intelligent Assistance</div>
            </div>
            <div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                Isolated
              </div>
              <div className="mt-1 text-sm text-[var(--text-secondary)]">Scalable Architecture</div>
            </div>
          </div>
        </div>
      </section>

      {/* Industries Section — all 18 industry cards */}
      <section id="industries" className="py-20 bg-[var(--bg-secondary)]/50 border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]" style={{ textWrap: 'balance' }}>
              Eighteen specialized workspaces built for distinct domains
            </h2>
            <p className="mt-3 text-base text-[var(--text-secondary)] leading-relaxed">
              Every industry runs with dedicated instructions, domain-specific prompts, separated conversation history, and its own organizational knowledge base.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {INDUSTRIES.map((industry, index) => (
              <button
                key={industry.id}
                type="button"
                onClick={() => onOpenAuth('signin', industry.id)}
                className="group text-left rounded-xl surface-card p-5 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-blue)]/60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="w-10 h-10 rounded-lg flex items-center justify-center border border-[var(--border-subtle)]"
                      style={{
                        backgroundColor: `${industry.accentHex}18`,
                        color: industry.accentHex,
                      }}
                    >
                      <IndustryIcon name={industry.iconName} className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-[var(--text-primary)]">
                    {industry.displayLabel}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {industry.shortDescription}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs font-medium text-[var(--accent-cyan)]">
                  <span>Open Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Workspace Pair */}
      <section className="py-20 border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-2 gap-6 items-stretch">
          <div className="rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-card)] flex flex-col">
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#0a1326]">
              <img
                src={HOSPITALITY_IMAGE}
                alt="Modern boutique hotel lobby at twilight representing the Hospitality workspace"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Hospitality · Guest Concierge</p>
                <h3 className="mt-2 font-display text-xl font-semibold text-[var(--text-primary)]">
                  Consistent guest guidance backed by your property policies
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  Upload check-in guidelines, amenity catalogs, and transport FAQs so front-desk teams answer guest enquiries accurately without guessing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth('signin', 'hospitality')}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-cyan)] hover:underline w-fit cursor-pointer"
              >
                Explore Hospitality workspace
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-card)] flex flex-col">
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#0a1326]">
              <img
                src={ROBOTICS_IMAGE}
                alt="Articulated robotic arm and matte carbon quadcopter drone on a dark workbench"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Robotics &amp; Drones · Technical Lab</p>
                <h3 className="mt-2 font-display text-xl font-semibold text-[var(--text-primary)]">
                  Engineering assistance grounded in datasheets and SOPs
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  Review PID loops, sensor wiring, firmware logic, and pre-flight safety checklists inside a focused workspace tuned for technical depth.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth('signin', 'robotics-drones')}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-cyan)] hover:underline w-fit cursor-pointer"
              >
                Explore Robotics &amp; Drones workspace
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section — Asymmetric Bento */}
      <section id="features" className="py-20 bg-[var(--bg-secondary)]/50 border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]" style={{ textWrap: 'balance' }}>
              Platform capabilities built for real organizations
            </h2>
            <p className="mt-3 text-base text-[var(--text-secondary)] leading-relaxed">
              Every layer of SohamAI is structured around strict tenant separation, transparent document indexing, and maintainable server-side AI integration.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 rounded-xl surface-card p-7">
              <Layers className="w-5 h-5 text-[var(--accent-cyan)]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-xl font-semibold text-[var(--text-primary)]">
                01. Industry-Specific AI
              </h3>
              <p className="mt-2 text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
                Each of the 18 workspaces enforces tailored instructions, safety boundaries, and prompt starters—so healthcare guidance never mirrors manufacturing SOPs or school tutoring.
              </p>
            </div>

            <div className="rounded-xl surface-card p-7">
              <MessageSquare className="w-5 h-5 text-[var(--accent-blue)]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
                02. Intelligent Conversations
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Persistent history with search, industry filtering, inline renaming, copy actions, and clear confirmation dialogs.
              </p>
            </div>

            <div className="rounded-xl surface-card p-7">
              <BookOpen className="w-5 h-5 text-[var(--accent-cyan)]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
                03. Knowledge Base Integration
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Upload PDF, DOCX, TXT, or CSV documents. Real extraction and chunking status ensures answers cite only verified indexed files.
              </p>
            </div>

            <div className="lg:col-span-2 rounded-xl surface-card p-7">
              <ShieldCheck className="w-5 h-5 text-[var(--accent-blue)]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-xl font-semibold text-[var(--text-primary)]">
                04. Secure Organization Workspaces
              </h3>
              <p className="mt-2 text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
                Run multiple schools, hotels, clinics, or companies under strict organization-level separation with owner, administrator, and member roles verified on the server for every request.
              </p>
            </div>

            <div className="rounded-xl surface-card p-7">
              <BarChart3 className="w-5 h-5 text-[var(--accent-cyan)]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
                05. Smart Analytics
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Live conversation counts, industry distribution, document totals, and recent activity computed directly from stored records.
              </p>
            </div>

            <div className="lg:col-span-2 rounded-xl surface-card p-7">
              <Building2 className="w-5 h-5 text-[var(--accent-blue)]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-xl font-semibold text-[var(--text-primary)]">
                06. Scalable Architecture
              </h3>
              <p className="mt-2 text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
                Provider-independent server-side AI adapters keep credentials off the browser and include an honest demo mode whenever live AI keys are not yet configured.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[260px] rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[#0a1326]">
              <img
                src={ABOUT_IMAGE}
                alt="Minimalist dark navy technology studio overlooking twilight skyline"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-sm font-medium text-[var(--accent-cyan)]">About SohamAI</p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]" style={{ textWrap: 'balance' }}>
              One foundation engineered to serve diverse teams without compromise
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
              Most organizations rely on disconnected chatbots that lack domain focus and mix internal knowledge across teams. SohamAI unifies 18 specialized AI assistants under a single architecture—while keeping every school, hotel, hospital, factory, farm, studio, and business isolated in its own secure workspace.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white transition-colors cursor-pointer"
              >
                Create Your Workspace
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('contact')}
                className="px-5 py-2.5 text-sm font-medium rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
              >
                Contact Team
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Professional Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <BrandLogo size="sm" />
            <p className="mt-3 text-sm text-[var(--text-secondary)] max-w-sm leading-relaxed">
              One platform. Multiple industries. Intelligent AI assistance with strict organization-level data separation.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
              <li>
                <a href="#about" className="hover:text-[var(--text-primary)] transition-colors">About SohamAI</a>
              </li>
              <li>
                <a href="#industries" className="hover:text-[var(--text-primary)] transition-colors">Industries</a>
              </li>
              <li>
                <a href="#features" className="hover:text-[var(--text-primary)] transition-colors">Features</a>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Legal &amp; Support</h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
              <li>
                <button type="button" onClick={() => setLegalModal('contact')} className="hover:text-[var(--text-primary)] transition-colors cursor-pointer">
                  Contact
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-[var(--text-primary)] transition-colors cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-[var(--text-primary)] transition-colors cursor-pointer">
                  Terms and Conditions
                </button>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[var(--border-subtle)] py-5 px-5 sm:px-8 text-center text-xs text-[var(--text-muted)]">
          © {new Date().getFullYear()} SohamAI. All rights reserved.
        </div>
      </footer>

      {/* Footer Info / Contact Modal */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl surface-card p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {legalModal === 'privacy' && 'Privacy Policy'}
                {legalModal === 'terms' && 'Terms and Conditions'}
                {legalModal === 'contact' && 'Contact SohamAI'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setLegalModal(null);
                  setContactSubmitted(false);
                  setContactError('');
                }}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {legalModal === 'privacy' && (
              <div className="mt-4 space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
                <p>
                  SohamAI isolates every organization’s conversations, uploaded knowledge-base documents, member rosters, and usage logs strictly on the server.
                </p>
                <p>
                  Uploaded documents (PDF, DOCX, TXT, CSV) are processed solely to answer questions for authorized members of the owning organization. Credentials and AI provider keys remain exclusively on the backend server.
                </p>
                <p>
                  Users may delete conversations or uploaded knowledge-base files at any time inside their signed-in workspace.
                </p>
              </div>
            )}

            {legalModal === 'terms' && (
              <div className="mt-4 space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
                <p>
                  SohamAI provides industry-configured AI assistants for informational, educational, and operational support. Assistants do not replace licensed physicians, attorneys, structural engineers, or emergency services.
                </p>
                <p>
                  Organization owners and administrators are responsible for managing member roles and ensuring uploaded documents comply with internal privacy and regulatory policies.
                </p>
              </div>
            )}

            {legalModal === 'contact' && (
              <div className="mt-4">
                {contactSubmitted ? (
                  <div className="rounded-lg surface-subtle p-4 text-sm text-[var(--text-primary)]">
                    Thank you for reaching out. Your enquiry note has been recorded locally for this session; sign in to open a dedicated Support workspace conversation.
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="contact-email" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                        Work Email
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="you@organization.com"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]"
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-message" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                        How can we help?
                      </label>
                      <textarea
                        id="contact-message"
                        rows={4}
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        placeholder="Tell us about your organization or industry workspace requirements..."
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)] resize-none"
                        required
                      />
                    </div>
                    {contactError && <p className="text-xs text-red-400">{contactError}</p>}
                    <button
                      type="submit"
                      className="w-full py-2.5 text-sm font-semibold rounded-lg bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white transition-colors cursor-pointer"
                    >
                      Send Enquiry
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
