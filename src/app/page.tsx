'use client';

import { useEffect } from 'react';
import { useAppStore } from '@/stores/app-store';
import { Sidebar } from '@/components/layout/Sidebar';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { BUILT_IN_AGENTS } from '@/lib/agents/definitions';

export default function Home() {
  const {
    agents,
    setAgents,
    cognitiveProfile,
    setProfile,
    updateAccessibility,
  } = useAppStore();

  // Load agents on mount
  useEffect(() => {
    if (agents.length === 0) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const safeAgents = BUILT_IN_AGENTS.map(({ systemPrompt, ...rest }) => rest);
      setAgents(safeAgents);
    }
  }, [agents.length, setAgents]);

  // Load cognitive profile from API on mount (if not already in store)
  useEffect(() => {
    if (!cognitiveProfile) {
      fetch('/api/profiles?userId=demo-user')
        .then(res => res.json())
        .then(data => {
          if (data.profile) {
            setProfile(data.profile);
          }
        })
        .catch(() => {
          // Profile not found — that's OK, user hasn't done assessment yet
        });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync accessibility settings from profile to store whenever profile changes
  useEffect(() => {
    if (cognitiveProfile?.accessibility) {
      const a = cognitiveProfile.accessibility;
      updateAccessibility({
        fontSize: a.fontSize,
        fontFamily: a.fontFamily,
        lineSpacing: a.lineSpacing,
        colorScheme: a.colorScheme,
        ttsEnabled: a.ttsEnabled,
        ttsSpeed: a.ttsSpeed,
        voiceInputEnabled: a.voiceInputEnabled,
      });
    }
  }, [cognitiveProfile, updateAccessibility]);

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <ChatInterface />
    </div>
  );
}
