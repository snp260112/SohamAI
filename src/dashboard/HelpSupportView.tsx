import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { AIStatus } from '../types/app.ts';

interface HelpSupportViewProps {
  aiStatus: AIStatus | null;
}

const FAQS = [
  {
    q: 'How are different organizations kept separate?',
    a: 'Every conversation, message, knowledge-base document, extracted excerpt, and analytics record is tagged with an organization ID. The backend verifies your membership and role on every single request before returning or modifying data.',
  },
  {
    q: 'Which file formats can I upload to the Knowledge Base?',
    a: 'You can upload PDF, DOCX, TXT, and CSV files up to 10 MB each. Documents are extracted and chunked on the server; only files marked "Indexed" are used to ground AI responses.',
  },
  {
    q: 'How do I add teammates to my organization?',
    a: 'Ask your teammate to sign in to SohamAI once. Then open Organization in the sidebar, enter their email address, choose Member or Administrator, and click Add Member.',
  },
  {
    q: 'What does Demo Mode mean?',
    a: 'If the server administrator has not configured a live AI provider secret (such as GEMINI_API_KEY) on the backend, SohamAI displays a clearly labelled demo response so you can test workflows without pretending it came from a live model.',
  },
  {
    q: 'Are Healthcare, Legal, Finance, Architecture, Manufacturing, or Sports responses certified professional advice?',
    a: 'No. Healthcare, Legal, Finance & Accounting, Architecture & Design, and Sports & Fitness guidance is strictly informational and never replaces licensed physicians, attorneys, CPAs, architects, structural engineers, or emergency services. Manufacturing instructions remind operators to follow OEM manuals, lockout/tagout, and on-site safety protocols.',
  },
];

export const HelpSupportView: React.FC<HelpSupportViewProps> = ({ aiStatus }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          Help &amp; Support
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Practical guides for getting started with SohamAI workspaces, documents, and organizations.
        </p>
      </div>

      {/* Honest AI Configuration Note */}
      <div className="rounded-xl surface-card p-6 space-y-2">
        <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
          AI Provider Status
        </h2>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {aiStatus?.liveConfigured
            ? 'A live server-side AI provider is active. All industry workspaces generate live responses while keeping provider credentials strictly on the server.'
            : 'Demo mode is active because no live server-side AI provider credential is configured in the hosting environment. Responses are clearly labelled as demo replies until the administrator sets the secret on the server.'}
        </p>
      </div>

      {/* FAQ Accordion */}
      <div className="rounded-xl surface-card divide-y divide-[var(--border-subtle)] overflow-hidden">
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q}>
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[var(--bg-secondary)]/50 transition-colors cursor-pointer"
              >
                <span className="text-sm font-medium text-[var(--text-primary)]">{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[var(--text-muted)] shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-6 pb-4 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Quick Start Card */}
      <div className="rounded-xl surface-card p-6 space-y-3">
        <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
          Windows CMD Local Development Commands
        </h2>
        <pre className="overflow-x-auto rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 text-xs font-mono text-[var(--text-primary)] leading-relaxed">
{`npm install
npm run build
npm run dev`}
        </pre>
        <p className="text-xs text-[var(--text-muted)]">
          See README.md in the project root for full beginner-friendly Windows CMD, VS Code, database, and Supabase setup steps.
        </p>
      </div>
    </div>
  );
};
