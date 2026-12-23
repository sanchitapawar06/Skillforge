import { useState, type FormEvent } from 'react';
import { SignatureLogo } from './SignatureLogo';
import type { ExperienceLevel, Profile } from '../types/database';

const INTEREST_OPTIONS = [
  'Software Engineering',
  'Frontend Development',
  'Backend Systems',
  'Data & Analytics',
  'Machine Learning',
  'Product Design',
  'DevOps & Cloud',
  'Cybersecurity',
  'Product Management',
  'Content & Writing',
];

const EXPERIENCE_OPTIONS: { value: ExperienceLevel; label: string }[] = [
  { value: '', label: 'Prefer not to say' },
  { value: 'student', label: 'Student' },
  { value: 'aspiring', label: 'Aspiring Developer / Creator' },
  { value: 'early_career', label: 'Early-Career Professional' },
  { value: 'switching', label: 'Career Switcher' },
  { value: 'creator', label: 'Independent Builder / Creator' },
  { value: 'experienced', label: 'Experienced Professional' },
];

interface OnboardingFlowProps {
  profile: Profile;
  onComplete: (updates: {
    display_name: string;
    career_interests: string[];
    experience_level: ExperienceLevel;
    daily_focus: string;
  }) => Promise<void>;
  onSkip: () => Promise<void>;
}

export function OnboardingFlow({ profile, onComplete, onSkip }: OnboardingFlowProps) {
  const [displayName, setDisplayName] = useState(profile.display_name || '');
  const [interests, setInterests] = useState<string[]>(profile.career_interests || []);
  const [experience, setExperience] = useState<ExperienceLevel>(profile.experience_level || '');
  const [dailyFocus, setDailyFocus] = useState(profile.daily_focus || '');
  const [saving, setSaving] = useState(false);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onComplete({
        display_name: displayName.trim(),
        career_interests: interests,
        experience_level: experience,
        daily_focus: dailyFocus.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F3ED] flex items-center justify-center p-6">
      <div className="w-full max-w-2xl space-y-8 animate-settle">
        <div className="flex items-center justify-between border-b hairline-gold pb-5">
          <SignatureLogo size={32} showWordmark />
          <span className="text-xs text-[#A5A5A5]">Workspace Setup</span>
        </div>

        <div className="space-y-2">
          <h1 className="text-4xl font-medium">Set up your private workspace</h1>
          <p className="text-sm text-[#A5A5A5] leading-relaxed">
            Every field below is optional. All six worksheets start completely blank so your thinking
            belongs solely to you.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#151515] border hairline-gold p-7 space-y-6">
          <label className="block space-y-1.5">
            <span className="text-xs text-[#A5A5A5]">Preferred display name</span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="How should your dashboard greet you?"
              className="w-full bg-[#0B0B0B] border border-[#2D2D2D] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] outline-none"
            />
          </label>

          <div className="space-y-2.5">
            <span className="text-xs text-[#A5A5A5] block">Career interests (optional)</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {INTEREST_OPTIONS.map((item) => {
                const active = interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleInterest(item)}
                    className={`px-3 py-2 text-xs text-left border transition-colors ${
                      active
                        ? 'border-[#D4AF37] bg-[#D4AF37]/12 text-[#F0D98A]'
                        : 'border-[#2B2B2B] bg-[#0B0B0B] text-[#A5A5A5] hover:text-[#F5F3ED]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs text-[#A5A5A5]">Current experience level</span>
            <select
              value={experience}
              onChange={(e) => setExperience(e.target.value as ExperienceLevel)}
              className="w-full bg-[#0B0B0B] border border-[#2D2D2D] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] outline-none"
            >
              {EXPERIENCE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs text-[#A5A5A5]">Current focus (optional)</span>
            <input
              type="text"
              value={dailyFocus}
              onChange={(e) => setDailyFocus(e.target.value)}
              placeholder="Leave blank if you want to discover this in Worksheet 1"
              className="w-full bg-[#0B0B0B] border border-[#2D2D2D] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] outline-none"
            />
          </label>

          <div className="flex items-center justify-between pt-3 border-t border-[#242424]">
            <button
              type="button"
              onClick={onSkip}
              disabled={saving}
              className="text-sm text-[#A5A5A5] hover:text-[#F5F3ED] transition-colors"
            >
              Skip for now
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 text-sm font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Enter Workspace'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
