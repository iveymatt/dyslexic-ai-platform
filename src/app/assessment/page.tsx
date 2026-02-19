'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/stores/app-store';
import { createEmptyProfile } from '@/lib/schemas/cognitive-profile';
import type { CognitiveProfile, NeurodivergentCondition } from '@/types';

const STEPS = [
  { id: 'identity', title: 'Who You Are', icon: '👋' },
  { id: 'conditions', title: 'Your Brain', icon: '🧠' },
  { id: 'processing', title: 'How You Process', icon: '⚡' },
  { id: 'thinking', title: 'How You Think', icon: '💭' },
  { id: 'communication', title: 'How You Communicate', icon: '💬' },
  { id: 'accessibility', title: 'What Helps You', icon: '♿' },
  { id: 'review', title: 'Your Profile', icon: '✨' },
];

const CONDITIONS: { id: NeurodivergentCondition; label: string; description: string }[] = [
  { id: 'dyslexia', label: 'Dyslexia', description: 'Reading, writing, spelling differences' },
  { id: 'adhd', label: 'ADHD', description: 'Attention, focus, executive function' },
  { id: 'autism', label: 'Autism', description: 'Social processing, sensory, pattern thinking' },
  { id: 'dyscalculia', label: 'Dyscalculia', description: 'Number processing differences' },
  { id: 'dysgraphia', label: 'Dysgraphia', description: 'Writing and fine motor differences' },
  { id: 'dyspraxia', label: 'Dyspraxia', description: 'Coordination and motor planning' },
  { id: 'anxiety', label: 'Anxiety', description: 'Stress response and worry patterns' },
  { id: 'other', label: 'Other / Prefer not to say', description: 'Your experience is valid regardless of labels' },
];

export default function AssessmentPage() {
  const router = useRouter();
  const { userId, cognitiveProfile: existingProfile, setProfile } = useAppStore();
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  // Initialize with existing profile if editing, otherwise create empty
  const [profile, setLocalProfile] = useState<CognitiveProfile>(() => {
    if (existingProfile) {
      return JSON.parse(JSON.stringify(existingProfile)) as CognitiveProfile;
    }
    return createEmptyProfile(userId);
  });

  // If existing profile is loaded after mount (async), update local state
  useEffect(() => {
    if (existingProfile && !profile.identity.displayName && existingProfile.identity.displayName) {
      setLocalProfile(JSON.parse(JSON.stringify(existingProfile)) as CognitiveProfile);
    }
  }, [existingProfile]); // eslint-disable-line react-hooks/exhaustive-deps

  const isEditing = !!existingProfile;

  const updateProfile = useCallback((path: string, value: unknown) => {
    setLocalProfile(prev => {
      const next = JSON.parse(JSON.stringify(prev)) as CognitiveProfile;
      const keys = path.split('.');
      let current: Record<string, unknown> = next as unknown as Record<string, unknown>;
      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]] as Record<string, unknown>;
      }
      current[keys[keys.length - 1]] = value;
      next.metadata.completionPercentage = Math.round(((step + 1) / STEPS.length) * 100);
      return next;
    });
  }, [step]);

  const nextStep = () => setStep(s => Math.min(s + 1, STEPS.length - 1));
  const prevStep = () => setStep(s => Math.max(s - 1, 0));

  const saveProfile = async () => {
    setSaving(true);
    const completed = {
      ...profile,
      metadata: {
        ...profile.metadata,
        completionPercentage: 100,
        updatedAt: new Date().toISOString(),
      },
    };
    setProfile(completed);

    try {
      await fetch('/api/profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, profileData: completed }),
      });
    } catch (err) {
      console.error('Failed to save profile:', err);
    }

    setSaving(false);
    setSaved(true);

    // Show success for 2 seconds, then navigate home
    setTimeout(() => {
      router.push('/');
    }, 2000);
  };

  // Success screen
  if (saved) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center max-w-md px-4">
          <div className="text-6xl mb-6">✨</div>
          <h1 className="text-3xl font-bold gradient-text mb-3">
            {isEditing ? 'Profile Updated!' : 'Profile Created!'}
          </h1>
          <p className="text-gray-400 mb-6 leading-relaxed">
            {profile.identity.displayName
              ? `Great job, ${profile.identity.displayName}!`
              : 'Great job!'}{' '}
            Your AI partner will now adapt to how your brain works.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mb-6">
            {profile.identity.conditions.map(c => (
              <span key={c} className="text-xs px-2 py-1 rounded-full bg-[#ff66cc]/10 text-[#ff66cc] border border-[#ff66cc]/30 capitalize">
                {c}
              </span>
            ))}
          </div>
          <p className="text-sm text-gray-500">
            Redirecting to chat...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col">
      {/* Progress bar */}
      <div className="w-full bg-[#1a1a2e] h-1">
        <div
          className="h-1 gradient-primary transition-all duration-500"
          style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
        />
      </div>

      {/* Header with back to chat */}
      <div className="flex items-center justify-between px-4 py-2">
        <button
          onClick={() => router.push('/')}
          className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
        >
          ← Back to chat
        </button>
        {isEditing && (
          <span className="text-xs text-[#66ccff] px-2 py-0.5 rounded bg-[#66ccff]/10 border border-[#66ccff]/30">
            Editing profile
          </span>
        )}
      </div>

      {/* Step indicator */}
      <div className="flex items-center justify-center gap-2 py-4 px-4">
        {STEPS.map((s, i) => (
          <button
            key={s.id}
            onClick={() => i <= step && setStep(i)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs transition-all ${
              i === step
                ? 'bg-[#ff66cc]/20 text-[#ff66cc] border border-[#ff66cc]/40'
                : i < step
                  ? 'bg-[#1a1a2e] text-gray-300 border border-[#2a2a4a] cursor-pointer hover:border-[#ff66cc]/40'
                  : 'bg-[#0f0f1e] text-gray-600 border border-[#1a1a2e]'
            }`}
          >
            <span>{s.icon}</span>
            <span className="hidden sm:inline">{s.title}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-xl">
          {step === 0 && (
            <StepCard title={isEditing ? 'Update your info' : "Let\u0027s get to know you"} subtitle="This helps your AI partner adapt to you.">
              <InputField
                label="What should I call you?"
                value={profile.identity.displayName}
                onChange={(v) => updateProfile('identity.displayName', v)}
                placeholder="Your name or nickname"
              />
              <InputField
                label="Pronouns (optional)"
                value={profile.identity.pronouns || ''}
                onChange={(v) => updateProfile('identity.pronouns', v)}
                placeholder="e.g. he/him, she/her, they/them"
              />
              <TextArea
                label="Tell me about yourself (optional)"
                value={profile.identity.selfDescription || ''}
                onChange={(v) => updateProfile('identity.selfDescription', v)}
                placeholder="Anything you want your AI partner to know about you..."
              />
            </StepCard>
          )}

          {step === 1 && (
            <StepCard title="How does your brain work?" subtitle="Select any that apply. No judgment, no diagnosis needed.">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CONDITIONS.map(condition => {
                  const selected = profile.identity.conditions.includes(condition.id);
                  return (
                    <button
                      key={condition.id}
                      onClick={() => {
                        const conditions = selected
                          ? profile.identity.conditions.filter(c => c !== condition.id)
                          : [...profile.identity.conditions, condition.id];
                        updateProfile('identity.conditions', conditions);
                      }}
                      className={`text-left p-3 rounded-xl border transition-all ${
                        selected
                          ? 'border-[#ff66cc] bg-[#ff66cc]/10 text-white'
                          : 'border-[#2a2a4a] bg-[#1a1a2e] text-gray-300 hover:border-[#ff66cc]/40'
                      }`}
                    >
                      <div className="font-medium text-sm">{condition.label}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{condition.description}</div>
                    </button>
                  );
                })}
              </div>
            </StepCard>
          )}

          {step === 2 && (
            <StepCard title="How do you process information?" subtitle="Move the sliders to match your experience.">
              <SliderField
                label="Visual (seeing)"
                value={profile.cognition.processingStyle.visual}
                onChange={(v) => updateProfile('cognition.processingStyle.visual', v)}
              />
              <SliderField
                label="Auditory (hearing)"
                value={profile.cognition.processingStyle.auditory}
                onChange={(v) => updateProfile('cognition.processingStyle.auditory', v)}
              />
              <SliderField
                label="Kinesthetic (doing)"
                value={profile.cognition.processingStyle.kinesthetic}
                onChange={(v) => updateProfile('cognition.processingStyle.kinesthetic', v)}
              />
              <SliderField
                label="Reading/Writing"
                value={profile.cognition.processingStyle.readingWriting}
                onChange={(v) => updateProfile('cognition.processingStyle.readingWriting', v)}
              />
            </StepCard>
          )}

          {step === 3 && (
            <StepCard title="How do you think?" subtitle="There&apos;s no wrong answer. Every brain is different.">
              <SliderField
                label="Linear vs Lateral"
                value={profile.cognition.thinkingPattern.lateral}
                onChange={(v) => {
                  updateProfile('cognition.thinkingPattern.lateral', v);
                  updateProfile('cognition.thinkingPattern.linear', 100 - v);
                }}
                leftLabel="Step-by-step"
                rightLabel="Non-linear, tangential"
              />
              <SliderField
                label="Concrete vs Abstract"
                value={profile.cognition.thinkingPattern.abstract}
                onChange={(v) => {
                  updateProfile('cognition.thinkingPattern.abstract', v);
                  updateProfile('cognition.thinkingPattern.concrete', 100 - v);
                }}
                leftLabel="Real-world examples"
                rightLabel="Concepts & ideas"
              />
              <SliderField
                label="Hyperfocus ability"
                value={profile.cognition.attentionProfile.hyperfocus}
                onChange={(v) => updateProfile('cognition.attentionProfile.hyperfocus', v)}
                leftLabel="Rarely"
                rightLabel="Frequently & intensely"
              />
              <SliderField
                label="Sustained attention"
                value={profile.cognition.attentionProfile.sustained}
                onChange={(v) => updateProfile('cognition.attentionProfile.sustained', v)}
                leftLabel="Short bursts"
                rightLabel="Long focus sessions"
              />
            </StepCard>
          )}

          {step === 4 && (
            <StepCard title="How do you prefer to communicate?" subtitle="This shapes how your AI partner responds.">
              <SelectField
                label="Tone"
                value={profile.communication.tone}
                onChange={(v) => updateProfile('communication.tone', v)}
                options={[
                  { value: 'casual', label: 'Casual — relaxed and friendly' },
                  { value: 'direct', label: 'Direct — get to the point' },
                  { value: 'gentle', label: 'Gentle — soft and encouraging' },
                  { value: 'formal', label: 'Formal — professional' },
                ]}
              />
              <SelectField
                label="Detail level"
                value={profile.communication.detailLevel}
                onChange={(v) => updateProfile('communication.detailLevel', v)}
                options={[
                  { value: 'minimal', label: 'Minimal — just the essentials' },
                  { value: 'moderate', label: 'Moderate — balanced' },
                  { value: 'comprehensive', label: 'Comprehensive — give me everything' },
                ]}
              />
              <SelectField
                label="Format preference"
                value={profile.communication.structurePreference}
                onChange={(v) => updateProfile('communication.structurePreference', v)}
                options={[
                  { value: 'bullets', label: 'Bullet points' },
                  { value: 'paragraphs', label: 'Paragraphs' },
                  { value: 'visual', label: 'Visual (diagrams, tables)' },
                  { value: 'mixed', label: 'Mixed — whatever fits' },
                ]}
              />
              <SelectField
                label="Input preference"
                value={profile.communication.inputPreference}
                onChange={(v) => updateProfile('communication.inputPreference', v)}
                options={[
                  { value: 'voice', label: 'Voice — I prefer speaking' },
                  { value: 'text', label: 'Text — I prefer typing' },
                  { value: 'mixed', label: 'Mixed — depends on the moment' },
                ]}
              />
            </StepCard>
          )}

          {step === 5 && (
            <StepCard title="What helps you focus?" subtitle="Customize your reading and display preferences.">
              <SelectField
                label="Font"
                value={profile.accessibility.fontFamily}
                onChange={(v) => updateProfile('accessibility.fontFamily', v)}
                options={[
                  { value: 'system-ui', label: 'System default' },
                  { value: 'OpenDyslexic', label: 'OpenDyslexic' },
                  { value: 'Comic Sans MS', label: 'Comic Sans' },
                  { value: 'Verdana', label: 'Verdana' },
                ]}
              />
              <SliderField
                label="Font size"
                value={profile.accessibility.fontSize}
                onChange={(v) => updateProfile('accessibility.fontSize', v)}
                min={14}
                max={28}
                leftLabel="14px"
                rightLabel="28px"
              />
              <SliderField
                label="Line spacing"
                value={Math.round(profile.accessibility.lineSpacing * 10)}
                onChange={(v) => updateProfile('accessibility.lineSpacing', v / 10)}
                min={12}
                max={25}
                leftLabel="Tight"
                rightLabel="Loose"
              />
              <div className="space-y-3">
                <ToggleField
                  label="Text-to-speech"
                  description="Read AI responses aloud"
                  value={profile.accessibility.ttsEnabled}
                  onChange={(v) => updateProfile('accessibility.ttsEnabled', v)}
                />
                <ToggleField
                  label="Voice input"
                  description="Speak instead of type"
                  value={profile.accessibility.voiceInputEnabled}
                  onChange={(v) => updateProfile('accessibility.voiceInputEnabled', v)}
                />
                <ToggleField
                  label="Reduced motion"
                  description="Minimize animations"
                  value={profile.accessibility.reducedMotion}
                  onChange={(v) => updateProfile('accessibility.reducedMotion', v)}
                />
              </div>
            </StepCard>
          )}

          {step === 6 && (
            <StepCard title="Your Cognitive Profile" subtitle={isEditing ? "Review your updated settings." : "Here\u0027s how your AI partner will adapt to you."}>
              <div className="space-y-4 bg-[#1a1a2e] rounded-xl border border-[#2a2a4a] p-5">
                <ReviewItem label="Name" value={profile.identity.displayName || 'Not set'} />
                <ReviewItem label="Conditions" value={profile.identity.conditions.join(', ') || 'None specified'} />
                <ReviewItem
                  label="Processing"
                  value={getDominantProcessing(profile.cognition.processingStyle)}
                />
                <ReviewItem
                  label="Thinking style"
                  value={profile.cognition.thinkingPattern.lateral > 50 ? 'Lateral (non-linear)' : 'Linear (step-by-step)'}
                />
                <ReviewItem label="Tone" value={profile.communication.tone} />
                <ReviewItem label="Detail" value={profile.communication.detailLevel} />
                <ReviewItem label="Format" value={profile.communication.structurePreference} />
                <ReviewItem label="Font" value={profile.accessibility.fontFamily} />
                <ReviewItem label="Voice input" value={profile.accessibility.voiceInputEnabled ? 'Enabled' : 'Disabled'} />
                <ReviewItem label="TTS" value={profile.accessibility.ttsEnabled ? 'Enabled' : 'Disabled'} />
              </div>
              <p className="text-xs text-gray-500 text-center mt-3">
                You can update these anytime from your dashboard.
              </p>
            </StepCard>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-8">
            <button
              onClick={step === 0 ? () => router.push('/') : prevStep}
              className="px-5 py-2.5 rounded-lg border border-[#2a2a4a] text-gray-300 hover:border-[#ff66cc] transition-colors"
            >
              {step === 0 ? 'Skip' : '← Back'}
            </button>
            {step < STEPS.length - 1 ? (
              <button
                onClick={nextStep}
                className="px-5 py-2.5 rounded-lg gradient-primary text-white font-medium hover:opacity-90 transition-opacity"
              >
                Next →
              </button>
            ) : (
              <button
                onClick={saveProfile}
                disabled={saving}
                className="px-5 py-2.5 rounded-lg gradient-primary text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {saving ? 'Saving...' : isEditing ? 'Save Changes ✨' : 'Save & Start Using Dyslexic AI ✨'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Sub-components ---

function StepCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-1">{title}</h2>
      <p className="text-gray-400 mb-6">{subtitle}</p>
      <div className="space-y-5">{children}</div>
    </div>
  );
}

function InputField({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-1.5">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-[#1a1a2e] border border-[#2a2a4a] rounded-lg px-4 py-2.5 text-gray-200 placeholder-gray-600 focus:border-[#ff66cc] outline-none transition-colors"
      />
    </div>
  );
}

function TextArea({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-1.5">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={3}
        className="w-full bg-[#1a1a2e] border border-[#2a2a4a] rounded-lg px-4 py-2.5 text-gray-200 placeholder-gray-600 focus:border-[#ff66cc] outline-none transition-colors resize-none"
      />
    </div>
  );
}

function SliderField({ label, value, onChange, min = 0, max = 100, leftLabel, rightLabel }: {
  label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; leftLabel?: string; rightLabel?: string;
}) {
  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <label className="text-sm font-medium text-gray-300">{label}</label>
        <span className="text-xs text-gray-500">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-2 rounded-full appearance-none cursor-pointer bg-[#1a1a2e] accent-[#ff66cc]"
      />
      {(leftLabel || rightLabel) && (
        <div className="flex justify-between text-xs text-gray-600 mt-1">
          <span>{leftLabel}</span>
          <span>{rightLabel}</span>
        </div>
      )}
    </div>
  );
}

function SelectField({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[];
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-1.5">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-[#1a1a2e] border border-[#2a2a4a] rounded-lg px-4 py-2.5 text-gray-200 focus:border-[#ff66cc] outline-none transition-colors"
      >
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}

function ToggleField({ label, description, value, onChange }: {
  label: string; description: string; value: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-2">
      <div>
        <div className="text-sm font-medium text-gray-300">{label}</div>
        <div className="text-xs text-gray-500">{description}</div>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`w-10 h-5 rounded-full transition-colors relative ${
          value ? 'bg-[#ff66cc]' : 'bg-[#2a2a4a]'
        }`}
        aria-label={`Toggle ${label}`}
      >
        <span
          className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
            value ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

function ReviewItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-1 border-b border-[#2a2a4a] last:border-0">
      <span className="text-sm text-gray-400">{label}</span>
      <span className="text-sm text-gray-200 capitalize">{value}</span>
    </div>
  );
}

function getDominantProcessing(style: { visual: number; auditory: number; kinesthetic: number; readingWriting: number }): string {
  const entries = Object.entries(style).sort(([, a], [, b]) => b - a);
  return entries[0][0].replace(/([A-Z])/g, ' $1').toLowerCase();
}
