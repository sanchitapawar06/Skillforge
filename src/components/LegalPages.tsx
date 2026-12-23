import { ArrowLeft, Shield, FileText, Mail, Server } from 'lucide-react';
import { SignatureLogo } from './SignatureLogo';

export type LegalView = 'privacy' | 'terms' | 'contact' | 'setup';

interface LegalPagesProps {
  view: LegalView;
  onBack: () => void;
  onSwitchView: (next: LegalView) => void;
}

export function LegalPages({ view, onBack, onSwitchView }: LegalPagesProps) {
  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F3ED]">
      <header className="border-b hairline-gold bg-[#0B0B0B]/95">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm text-[#A5A5A5] hover:text-[#F5F3ED] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <SignatureLogo size={28} showWordmark />
          <div className="flex items-center gap-5 text-sm">
            {([
              ['privacy', 'Privacy'],
              ['terms', 'Terms'],
              ['contact', 'Contact'],
              ['setup', 'Setup'],
            ] as [LegalView, string][]).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onSwitchView(key)}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  view === key ? 'text-[#D4AF37]' : 'text-[#A5A5A5] hover:text-[#F5F3ED]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-16 space-y-10">
        {view === 'privacy' && (
          <>
            <div className="space-y-3 border-b hairline-gold pb-8">
              <div className="flex items-center gap-2 text-xs text-[#D4AF37]">
                <Shield className="w-4 h-4" />
                <span>Data Privacy &amp; Ownership</span>
              </div>
              <h1 className="text-4xl sm:text-5xl font-medium">Privacy Policy</h1>
              <p className="text-sm text-[#A5A5A5]">
                Your worksheets, reflections, daily logs, and projects belong exclusively to your account.
              </p>
            </div>
            <section className="space-y-6 text-[15px] leading-relaxed text-[#D6D3CB]">
              <div>
                <h2 className="text-2xl text-[#F5F3ED] mb-2">What we collect</h2>
                <p>
                  We store only the information required to run your workspace: your email address, full
                  name, optional display name, onboarding preferences, worksheet responses, daily tasks,
                  reflections, focus sessions, projects, milestones, weekly schedules, reviews, content logs,
                  and consent choices.
                </p>
              </div>
              <div>
                <h2 className="text-2xl text-[#F5F3ED] mb-2">Strict data isolation</h2>
                <p>
                  Every user-owned record in PostgreSQL is protected by Supabase Row Level Security (RLS).
                  You can read, update, export, and delete only your own records. We never sell personal
                  information, share private worksheet answers with other users, or publish private content
                  inside platform analytics.
                </p>
              </div>
              <div>
                <h2 className="text-2xl text-[#F5F3ED] mb-2">Administrator visibility &amp; consent</h2>
                <p>
                  Administrators may view non-identifying platform aggregates and account summary counts
                  (such as completion counts and project counts). Private worksheet answers, reflections,
                  and detailed task descriptions are never visible to administrators unless you explicitly
                  enable inspection inside Account Settings. Every access is recorded in an immutable audit
                  log visible to you, and you may revoke consent at any time.
                </p>
              </div>
              <div>
                <h2 className="text-2xl text-[#F5F3ED] mb-2">Your rights &amp; deletion</h2>
                <p>
                  You can export your complete workspace as JSON or PDF at any time from Account Settings,
                  sign out of all sessions, or permanently delete your account and associated records.
                </p>
              </div>
              <div>
                <h2 className="text-2xl text-[#F5F3ED] mb-2">Cookies &amp; browser storage</h2>
                <p>
                  Supabase Authentication stores session tokens locally in your browser strictly to keep
                  you signed in across visits. No third-party advertising trackers are used.
                </p>
              </div>
            </section>
          </>
        )}

        {view === 'terms' && (
          <>
            <div className="space-y-3 border-b hairline-gold pb-8">
              <div className="flex items-center gap-2 text-xs text-[#D4AF37]">
                <FileText className="w-4 h-4" />
                <span>Platform Terms</span>
              </div>
              <h1 className="text-4xl sm:text-5xl font-medium">Terms of Service</h1>
              <p className="text-sm text-[#A5A5A5]">Clear expectations for using The S Buildbook responsibly.</p>
            </div>
            <section className="space-y-6 text-[15px] leading-relaxed text-[#D6D3CB]">
              <div>
                <h2 className="text-2xl text-[#F5F3ED] mb-2">Account responsibility</h2>
                <p>
                  Each person creates an individual account using accurate email details. You are
                  responsible for maintaining the confidentiality of your credentials and any content
                  saved inside your workspace.
                </p>
              </div>
              <div>
                <h2 className="text-2xl text-[#F5F3ED] mb-2">Acceptable use</h2>
                <p>
                  Do not attempt to bypass Row Level Security, probe other users&apos; data, abuse server
                  endpoints, or upload malicious links or scripts. Accounts violating these standards may
                  be suspended by an authorized administrator, with the action recorded in the audit log.
                </p>
              </div>
              <div>
                <h2 className="text-2xl text-[#F5F3ED] mb-2">Administrator roles</h2>
                <p>
                  Public registration always assigns the standard user role. Administrator privileges are
                  provisioned exclusively through secure server-side setup by the platform owner.
                </p>
              </div>
              <div>
                <h2 className="text-2xl text-[#F5F3ED] mb-2">Content ownership &amp; exports</h2>
                <p>
                  You retain full ownership of everything you write, plan, and ship inside The S Buildbook.
                  No career outcome or hiring guarantee is implied; results depend on consistent personal execution.
                </p>
              </div>
            </section>
          </>
        )}

        {view === 'contact' && (
          <>
            <div className="space-y-3 border-b hairline-gold pb-8">
              <div className="flex items-center gap-2 text-xs text-[#D4AF37]">
                <Mail className="w-4 h-4" />
                <span>Support &amp; Inquiries</span>
              </div>
              <h1 className="text-4xl sm:text-5xl font-medium">Contact</h1>
              <p className="text-sm text-[#A5A5A5]">
                Questions regarding your account, privacy rights, or platform deployment.
              </p>
            </div>
            <div className="bg-[#151515] border hairline-gold p-8 space-y-5">
              <p className="text-[15px] leading-relaxed text-[#D6D3CB]">
                Signed-in members can submit feature suggestions, bug reports, or general feedback directly
                inside <span className="text-[#F5F3ED]">Account Settings</span>, where every submission is
                tracked by the platform owner.
              </p>
              <div className="border-t hairline-gold pt-5 text-sm text-[#A5A5A5] space-y-2">
                <p>
                  For deployment owners: update your public contact address inside the landing page
                  settings or repository README before launching to production.
                </p>
              </div>
            </div>
          </>
        )}

        {view === 'setup' && (
          <>
            <div className="space-y-3 border-b hairline-gold pb-8">
              <div className="flex items-center gap-2 text-xs text-[#D4AF37]">
                <Server className="w-4 h-4" />
                <span>Supabase · GitHub · Netlify</span>
              </div>
              <h1 className="text-4xl sm:text-5xl font-medium">Deployment &amp; Setup Guide</h1>
              <p className="text-sm text-[#A5A5A5]">
                Connect a real Supabase backend and deploy securely through GitHub and Netlify.
              </p>
            </div>
            <ol className="space-y-6 text-[15px] leading-relaxed text-[#D6D3CB]">
              <li className="border-b hairline-gold pb-6">
                <h2 className="text-2xl text-[#F5F3ED] mb-2">1. Create your Supabase project</h2>
                <p>
                  In Supabase, open the SQL Editor and run the complete schema migration located at{' '}
                  <code className="font-mono text-xs text-[#F0D98A]">supabase/migrations/001_initial_schema.sql</code>.
                  This creates all 20 relational tables, automatic new-user triggers, Row Level Security
                  policies, and static reference seeds without creating any fake users.
                </p>
              </li>
              <li className="border-b hairline-gold pb-6">
                <h2 className="text-2xl text-[#F5F3ED] mb-2">2. Configure authentication URLs</h2>
                <p>
                  In Supabase Authentication → URL Configuration, add your local development URL and your
                  deployed Netlify domain to both Site URL and Redirect URLs so email verification and
                  password reset links return cleanly.
                </p>
              </li>
              <li className="border-b hairline-gold pb-6">
                <h2 className="text-2xl text-[#F5F3ED] mb-2">3. Set environment variables</h2>
                <p>Configure these variables locally (in <code className="font-mono text-xs text-[#F0D98A]">.env</code>) and in Netlify Site Configuration → Environment Variables:</p>
                <div className="mt-3 bg-[#151515] border hairline-gold p-4 font-mono text-xs text-[#F0D98A] space-y-1">
                  <div>VITE_SUPABASE_URL=https://your-project.supabase.co</div>
                  <div>VITE_SUPABASE_ANON_KEY=your-public-anon-key</div>
                  <div>SUPABASE_URL=https://your-project.supabase.co</div>
                  <div>SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key</div>
                </div>
                <p className="mt-2 text-xs text-[#A5A5A5]">
                  Never prefix <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> with <code className="font-mono">VITE_</code>.
                </p>
              </li>
              <li className="border-b hairline-gold pb-6">
                <h2 className="text-2xl text-[#F5F3ED] mb-2">4. Deploy through GitHub and Netlify</h2>
                <p>
                  Push the repository to GitHub and connect it to Netlify. The included{' '}
                  <code className="font-mono text-xs text-[#F0D98A]">netlify.toml</code> automatically builds
                  the Vite frontend, serves SPA routes, and deploys{' '}
                  <code className="font-mono text-xs text-[#F0D98A]">netlify/functions/api.ts</code> under{' '}
                  <code className="font-mono text-xs text-[#F0D98A]">/api/*</code>.
                </p>
              </li>
              <li>
                <h2 className="text-2xl text-[#F5F3ED] mb-2">5. Promote your first administrator</h2>
                <p>
                  Register your own account through the live Sign Up screen, confirm your email, then run{' '}
                  <code className="font-mono text-xs text-[#F0D98A]">supabase/seed_admin.sql</code> in the
                  Supabase SQL Editor to grant yourself the <code className="font-mono text-xs text-[#F0D98A]">admin</code> role.
                  Refresh the app and the separate Admin Console button becomes available.
                </p>
              </li>
            </ol>
          </>
        )}
      </main>
    </div>
  );
}
