import { useState, type FormEvent } from 'react';
import { Download, Shield, Trash2, LogOut, Send } from 'lucide-react';
import type {
  AdminAuditLog,
  ExperienceLevel,
  FeedbackCategory,
  FeedbackItem,
  Profile,
  UserConsent,
  WorksheetResponseRow,
} from '../../types/database';
import { apiRequest, formatShortDate, supabase } from '../../lib/supabase';
import { downloadJson, exportAllWorksheetsPdf } from '../../lib/export';
import { ConfirmModal } from '../ConfirmModal';
import { useToast } from '../Toast';

interface AccountSettingsProps {
  profile: Profile;
  consent: UserConsent | null;
  auditLogsForUser: AdminAuditLog[];
  feedbackList: FeedbackItem[];
  worksheetResponses: WorksheetResponseRow[];
  fullWorkspaceSnapshot: Record<string, unknown>;
  onUpdateProfile: (patch: Partial<Profile>) => Promise<void>;
  onUpdateConsent: (allow: boolean) => Promise<void>;
  onSubmitFeedback: (category: FeedbackCategory, subject: string, message: string) => Promise<void>;
  onDeletedAccount: () => void;
  onSignOutAll: () => Promise<void>;
}

export function AccountSettings({
  profile,
  consent,
  auditLogsForUser,
  feedbackList,
  worksheetResponses,
  fullWorkspaceSnapshot,
  onUpdateProfile,
  onUpdateConsent,
  onSubmitFeedback,
  onDeletedAccount,
  onSignOutAll,
}: AccountSettingsProps) {
  const { notify } = useToast();
  const [fullName, setFullName] = useState(profile.full_name || '');
  const [displayName, setDisplayName] = useState(profile.display_name || '');
  const [experience, setExperience] = useState<ExperienceLevel>(profile.experience_level || '');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [fbCategory, setFbCategory] = useState<FeedbackCategory>('Feature Suggestion');
  const [fbSubject, setFbSubject] = useState('');
  const [fbMessage, setFbMessage] = useState('');
  const [sendingFb, setSendingFb] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onUpdateProfile({
        full_name: fullName.trim(),
        display_name: displayName.trim(),
        experience_level: experience,
      });
      notify('success', 'Profile updated.');
    } catch (err: any) {
      notify('error', err?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (newPassword.length < 8) {
      notify('error', 'New password must be at least 8 characters.');
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      notify('error', error.message);
      return;
    }
    setNewPassword('');
    notify('success', 'Password updated.');
  };

  const handleFeedback = async (e: FormEvent) => {
    e.preventDefault();
    if (!fbSubject.trim() || !fbMessage.trim()) {
      notify('error', 'Enter both subject and message.');
      return;
    }
    setSendingFb(true);
    try {
      await onSubmitFeedback(fbCategory, fbSubject.trim(), fbMessage.trim());
      setFbSubject('');
      setFbMessage('');
      notify('success', 'Feedback submitted. Thank you.');
    } catch (err: any) {
      notify('error', err?.message || 'Could not send feedback.');
    } finally {
      setSendingFb(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await apiRequest('/api/account/delete', { method: 'POST' });
      notify('success', 'Your account and associated records have been deleted.');
      setDeleteOpen(false);
      onDeletedAccount();
    } catch (err: any) {
      notify('error', err?.message || 'Account deletion failed. Ensure server-side Supabase credentials are configured.');
    } finally {
      setDeleting(false);
    }
  };

  const allowInspection = Boolean(consent?.allow_admin_workspace_inspection);

  return (
    <div className="space-y-8 animate-settle max-w-4xl">
      <header className="pb-6 border-b hairline-gold">
        <p className="text-xs text-[#D4AF37]">Privacy, Security &amp; Preferences</p>
        <h1 className="text-4xl font-medium mt-1">Account Settings</h1>
      </header>

      {/* Profile */}
      <form onSubmit={handleSaveProfile} className="bg-[#151515] border hairline-gold p-6 space-y-4">
        <h2 className="text-2xl font-medium">Profile Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <label className="block space-y-1.5">
            <span className="text-xs text-[#A5A5A5]">Full name</span>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-2 text-[#F5F3ED] outline-none focus:border-[#D4AF37]"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs text-[#A5A5A5]">Display name</span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-2 text-[#F5F3ED] outline-none focus:border-[#D4AF37]"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs text-[#A5A5A5]">Email (read-only)</span>
            <input
              type="email"
              value={profile.email}
              disabled
              className="w-full bg-[#101010] border border-[#242424] px-3 py-2 text-[#7A7A7A]"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs text-[#A5A5A5]">Experience level</span>
            <select
              value={experience}
              onChange={(e) => setExperience(e.target.value as ExperienceLevel)}
              className="w-full bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-2 text-[#F5F3ED] outline-none focus:border-[#D4AF37]"
            >
              <option value="">Not specified</option>
              <option value="student">Student</option>
              <option value="aspiring">Aspiring Developer / Creator</option>
              <option value="early_career">Early-Career Professional</option>
              <option value="switching">Career Switcher</option>
              <option value="creator">Independent Builder</option>
              <option value="experienced">Experienced Professional</option>
            </select>
          </label>
        </div>
        <button
          type="submit"
          disabled={savingProfile}
          className="px-5 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] disabled:opacity-50"
        >
          {savingProfile ? 'Saving…' : 'Save Profile'}
        </button>
      </form>

      {/* Password & Sessions */}
      <form onSubmit={handlePasswordChange} className="bg-[#151515] border hairline-gold p-6 space-y-4">
        <h2 className="text-2xl font-medium">Security &amp; Sessions</h2>
        <div className="flex flex-col sm:flex-row gap-3 max-w-lg">
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 8 characters)"
            className="flex-1 bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-2 text-sm text-[#F5F3ED] outline-none focus:border-[#D4AF37]"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium border hairline-gold text-[#F0D98A] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
          >
            Update Password
          </button>
        </div>
        <div className="pt-3 border-t border-[#242424]">
          <button
            type="button"
            onClick={() => void onSignOutAll()}
            className="text-xs text-[#A5A5A5] hover:text-[#F5F3ED] inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out from all active sessions
          </button>
        </div>
      </form>

      {/* Consent & Audit Visibility */}
      <section className="bg-[#151515] border hairline-gold p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-2xl font-medium">Privacy &amp; Admin Inspection Consent</h2>
            <p className="text-xs leading-relaxed text-[#A5A5A5]">
              By default, administrators cannot read your private worksheet answers, daily
              reflections, or task notes. Only enable this if you explicitly request support. Every
              administrator access is logged below and you may revoke consent at any moment.
            </p>
          </div>
        </div>

        <label className="flex items-center justify-between gap-4 border border-[#282828] bg-[#0B0B0B] p-4 cursor-pointer">
          <span className="text-sm text-[#F5F3ED]">
            Allow authorized administrators to inspect my workspace content
          </span>
          <input
            type="checkbox"
            checked={allowInspection}
            onChange={(e) => void onUpdateConsent(e.target.checked)}
            className="w-4 h-4 accent-[#D4AF37] shrink-0"
          />
        </label>

        {auditLogsForUser.length > 0 && (
          <div className="space-y-2 pt-2">
            <p className="text-xs text-[#A5A5A5]">Recorded admin access to your account:</p>
            <ul className="divide-y divide-[#222222] text-xs">
              {auditLogsForUser.slice(0, 8).map((log) => (
                <li key={log.id} className="py-2 flex items-center justify-between gap-4">
                  <span className="text-[#F5F3ED]">
                    {log.action.replace(/_/g, ' ')} by {log.admin_email || 'Admin'}
                  </span>
                  <span className="font-mono text-[#7A7A7A] shrink-0">
                    {formatShortDate(log.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Data Export */}
      <section className="bg-[#151515] border hairline-gold p-6 space-y-4">
        <h2 className="text-2xl font-medium">Export Your Data</h2>
        <p className="text-xs text-[#A5A5A5]">
          Download your complete personal workspace in JSON or export all six worksheets together as PDF.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => downloadJson('the-s-buildbook-workspace.json', fullWorkspaceSnapshot)}
            className="px-4 py-2 text-xs font-medium border hairline-gold text-[#F0D98A] hover:border-[#D4AF37] inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Download JSON Export
          </button>
          <button
            type="button"
            onClick={() => exportAllWorksheetsPdf(worksheetResponses)}
            className="px-4 py-2 text-xs border border-[#2C2C2C] text-[#F5F3ED] hover:border-[#D4AF37] inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export All 6 Worksheets (PDF)
          </button>
        </div>
      </section>

      {/* Feedback */}
      <section className="bg-[#151515] border hairline-gold p-6 space-y-4">
        <h2 className="text-2xl font-medium">Submit Feedback</h2>
        <form onSubmit={handleFeedback} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={fbCategory}
              onChange={(e) => setFbCategory(e.target.value as FeedbackCategory)}
              className="bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-2 text-xs text-[#F5F3ED] outline-none"
            >
              <option value="Feature Suggestion">Feature Suggestion</option>
              <option value="Bug Report">Bug Report</option>
              <option value="General Feedback">General Feedback</option>
            </select>
            <input
              type="text"
              value={fbSubject}
              onChange={(e) => setFbSubject(e.target.value)}
              placeholder="Short subject"
              className="sm:col-span-2 bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-2 text-sm text-[#F5F3ED] outline-none focus:border-[#D4AF37]"
            />
          </div>
          <textarea
            rows={3}
            value={fbMessage}
            onChange={(e) => setFbMessage(e.target.value)}
            placeholder="Share your suggestion, issue, or feedback..."
            className="w-full bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-2 text-sm text-[#F5F3ED] outline-none focus:border-[#D4AF37]"
          />
          <button
            type="submit"
            disabled={sendingFb}
            className="px-5 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            {sendingFb ? 'Sending…' : 'Send Feedback'}
          </button>
        </form>

        {feedbackList.length > 0 && (
          <ul className="divide-y divide-[#222222] pt-3 border-t border-[#242424] text-xs">
            {feedbackList.map((f) => (
              <li key={f.id} className="py-2.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[#F5F3ED]">{f.subject}</p>
                  <p className="text-[#7A7A7A]">
                    {f.category} · {f.status}
                    {f.admin_note ? ` · Response: ${f.admin_note}` : ''}
                  </p>
                </div>
                <span className="font-mono text-[#7A7A7A] shrink-0">
                  {formatShortDate(f.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Danger Zone */}
      <section className="bg-[#151515] border border-[#DC2626]/40 p-6 space-y-3">
        <h2 className="text-2xl font-medium text-[#FCA5A5]">Delete Account</h2>
        <p className="text-xs text-[#A5A5A5] leading-relaxed">
          Permanently delete your account, worksheets, tasks, reflections, projects, and activity
          records. This action cannot be undone.
        </p>
        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          className="px-4 py-2 text-xs font-medium bg-[#991B1B] text-[#F5F3ED] hover:bg-[#B91C1C] inline-flex items-center gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete My Account
        </button>
      </section>

      <ConfirmModal
        open={deleteOpen}
        title="Permanently delete your account?"
        description="All worksheets, daily logs, projects, reviews, and profile details will be deleted immediately."
        confirmLabel="Delete Account Permanently"
        destructive
        loading={deleting}
        onConfirm={handleDeleteAccount}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
