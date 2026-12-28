import React from 'react';
import { SOHAMAI_LOGO_SRC } from './BrandLogo.tsx';

interface StartupScreenProps {
  exiting?: boolean;
  subtitle?: string;
}

export const StartupScreen: React.FC<StartupScreenProps> = ({
  exiting = false,
  subtitle = 'One Platform. Multiple Industries. Intelligent AI Assistance.',
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading SohamAI"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 bg-[#040917] transition-opacity duration-500 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle deep-space navy radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.22)_0%,rgba(34,211,238,0.08)_38%,transparent_72%)] blur-2xl sohamai-glow-pulse" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.08),transparent_55%)]" />
      </div>

      {/* Centered Logo & Identity */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-md sohamai-fade-up">
        <div className="relative mb-7">
          <div
            aria-hidden="true"
            className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-blue-600/35 via-sky-400/20 to-cyan-300/35 blur-2xl animate-pulse"
          />
          <div className="relative p-1.5 rounded-3xl border border-sky-300/20 bg-[#050c21]/90 shadow-[0_20px_70px_rgba(14,165,233,0.25)]">
            <img
              src={SOHAMAI_LOGO_SRC}
              alt="SohamAI"
              className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl object-cover block"
            />
          </div>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#eaf0ff]">
          Soham<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">AI</span>
        </h1>

        <p className="mt-2.5 text-sm sm:text-[15px] text-[#9fb0cc] leading-relaxed">
          {subtitle}
        </p>

        {/* Smooth Branded Progress Bar */}
        <div className="mt-8 w-48 sm:w-56 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-blue-500 via-sky-400 to-cyan-300 sohamai-startup-bar" />
        </div>
      </div>
    </div>
  );
};
