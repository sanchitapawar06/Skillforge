import { AlertTriangle, Database, ShieldCheck, ArrowRight } from 'lucide-react';
import { supabaseConfigStatus } from '../lib/supabase';

interface SetupNoticeProps {
  compact?: boolean;
  onOpenSetupGuide?: () => void;
}

export function SetupNotice({ compact = false, onOpenSetupGuide }: SetupNoticeProps) {
  if (supabaseConfigStatus.isConfigured) return null;

  if (compact) {
    return (
      <div className="border border-[#D4AF37]/35 bg-[#151515] px-4 py-3 text-sm text-[#F5F3ED] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
          <p className="text-[#A5A5A5] leading-relaxed">
            <span className="text-[#F5F3ED] font-medium">Supabase is not connected yet.</span>{' '}
            Authentication and database persistence remain disabled until{' '}
            <code className="font-mono text-xs text-[#F0D98A]">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono text-xs text-[#F0D98A]">VITE_SUPABASE_ANON_KEY</code> are configured.
          </p>
        </div>
        {onOpenSetupGuide && (
          <button
            type="button"
            onClick={onOpenSetupGuide}
            className="text-xs font-medium text-[#D4AF37] hover:text-[#F0D98A] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            View setup guide
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="border border-[#D4AF37]/35 bg-[#151515] p-6 space-y-5">
      <div className="flex items-start gap-3">
        <Database className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
        <div>
          <h3 className="text-2xl font-medium text-[#F5F3ED]">Supabase Backend Required</h3>
          <p className="mt-1.5 text-sm text-[#A5A5A5] leading-relaxed max-w-2xl">
            The S Buildbook never simulates authentication or saves fake user accounts. Connect your
            Supabase project to activate registration, email verification, private PostgreSQL storage,
            Row Level Security, and the isolated admin console.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t hairline-gold">
        <div className="space-y-2 text-sm">
          <p className="text-[#F5F3ED] font-medium">Required Environment Variables</p>
          <ul className="space-y-1.5 text-[#A5A5A5] font-mono text-xs">
            <li className="flex items-center justify-between border-b border-[#242424] pb-1.5">
              <span>VITE_SUPABASE_URL</span>
              <span className={supabaseConfigStatus.hasUrl ? 'text-[#D4AF37]' : 'text-[#A5A5A5]'}>
                {supabaseConfigStatus.hasUrl ? 'Configured' : 'Missing'}
              </span>
            </li>
            <li className="flex items-center justify-between border-b border-[#242424] pb-1.5">
              <span>VITE_SUPABASE_ANON_KEY</span>
              <span className={supabaseConfigStatus.hasAnonKey ? 'text-[#D4AF37]' : 'text-[#A5A5A5]'}>
                {supabaseConfigStatus.hasAnonKey ? 'Configured' : 'Missing'}
              </span>
            </li>
            <li className="flex items-center justify-between pb-1">
              <span>SUPABASE_SERVICE_ROLE_KEY</span>
              <span className="text-[#A5A5A5]">Server-side only</span>
            </li>
          </ul>
        </div>
        <div className="space-y-2 text-sm">
          <p className="text-[#F5F3ED] font-medium flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
            Setup Sequence
          </p>
          <ol className="list-decimal list-inside space-y-1 text-[#A5A5A5] leading-relaxed">
            <li>Create a Supabase project and run <code className="font-mono text-xs text-[#F0D98A]">supabase/migrations/001_initial_schema.sql</code>.</li>
            <li>Set public and server-side environment variables in <code className="font-mono text-xs text-[#F0D98A]">.env</code> or Netlify.</li>
            <li>Register your owner account, then run <code className="font-mono text-xs text-[#F0D98A]">supabase/seed_admin.sql</code>.</li>
          </ol>
        </div>
      </div>

      {onOpenSetupGuide && (
        <div className="pt-1">
          <button
            type="button"
            onClick={onOpenSetupGuide}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#D4AF37] hover:text-[#F0D98A] transition-colors"
          >
            Open complete deployment &amp; security checklist
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
