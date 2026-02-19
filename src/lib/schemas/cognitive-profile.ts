// ============================================================
// Cognitive Profile Schema — The Core IP
// ============================================================
// This schema defines how a user's cognitive patterns are captured,
// stored, and used to adapt agent behavior. It is the foundation
// of the platform's differentiation and future licensing revenue.

import type { CognitiveProfile } from '@/types';
import { v4 as uuid } from 'uuid';

export function createEmptyProfile(userId: string): CognitiveProfile {
  const now = new Date().toISOString();
  return {
    version: '1.0',
    id: uuid(),
    userId,
    identity: {
      displayName: '',
      conditions: [],
    },
    cognition: {
      processingStyle: { visual: 50, auditory: 50, kinesthetic: 50, readingWriting: 50 },
      thinkingPattern: { linear: 50, lateral: 50, abstract: 50, concrete: 50 },
      attentionProfile: { sustained: 50, selective: 50, divided: 50, hyperfocus: 50 },
      memoryProfile: { working: 50, longTerm: 50, procedural: 50, episodic: 50 },
      energyPattern: { peakHours: [9, 10, 11], crashHours: [14, 15], averageStamina: 50 },
    },
    communication: {
      inputPreference: 'mixed',
      outputPreference: 'mixed',
      tone: 'casual',
      detailLevel: 'moderate',
      structurePreference: 'bullets',
      jargonTolerance: 30,
    },
    accessibility: {
      fontSize: 18,
      fontFamily: 'system-ui',
      lineSpacing: 1.6,
      letterSpacing: 0.5,
      colorScheme: 'dark',
      ttsEnabled: false,
      ttsSpeed: 1.0,
      voiceInputEnabled: true,
      reducedMotion: false,
      readingGuide: false,
    },
    agentPreferences: {
      defaultMode: 'socratic',
      defaultAgent: 'think-out-loud',
      agentPersonality: 'supportive',
      responseLength: 'standard',
    },
    licensing: {
      exportable: false,
      shareable: false,
      installableByAgents: true,
    },
    metadata: {
      createdAt: now,
      updatedAt: now,
      assessmentVersion: '1.0',
      completionPercentage: 0,
      source: 'assessment',
    },
  };
}

/**
 * Generate system prompt modifiers from a cognitive profile.
 * This is injected into every agent's system prompt to personalize behavior.
 */
export function profileToPromptContext(profile: CognitiveProfile): string {
  const parts: string[] = [];

  // Identity context
  const name = profile.identity.displayName || 'the user';
  parts.push(`You are speaking with ${name}.`);

  if (profile.identity.conditions.length > 0) {
    parts.push(
      `They identify as neurodivergent (${profile.identity.conditions.join(', ')}).`
    );
  }

  // Processing style
  const ps = profile.cognition.processingStyle;
  const dominant = Object.entries(ps).sort((a, b) => b[1] - a[1])[0];
  parts.push(`Their dominant processing style is ${dominant[0]} (${dominant[1]}/100).`);

  // Thinking pattern
  const tp = profile.cognition.thinkingPattern;
  if (tp.lateral > tp.linear) {
    parts.push('They think laterally — expect non-linear connections and tangents. Embrace this.');
  } else {
    parts.push('They prefer linear, step-by-step reasoning. Be structured and sequential.');
  }

  // Attention
  const ap = profile.cognition.attentionProfile;
  if (ap.hyperfocus > 70) {
    parts.push('They can hyperfocus intensely. Help them channel it productively.');
  }
  if (ap.sustained < 40) {
    parts.push('They have lower sustained attention. Keep responses concise and chunked.');
  }

  // Communication
  const comm = profile.communication;
  parts.push(`Communication preferences: ${comm.tone} tone, ${comm.detailLevel} detail, ${comm.structurePreference} format.`);

  if (comm.jargonTolerance < 30) {
    parts.push('Avoid jargon and technical terms. Use plain language.');
  }

  // Response length
  const lengthMap = { brief: '2-4 sentences', standard: '1-2 paragraphs', detailed: '2-4 paragraphs' };
  parts.push(`Target response length: ${lengthMap[profile.agentPreferences.responseLength]}.`);

  return parts.join('\n');
}

/**
 * Export profile as portable JSON for licensing/sharing.
 */
export function exportProfile(profile: CognitiveProfile): string {
  if (!profile.licensing.exportable) {
    throw new Error('Profile export not enabled for this tier');
  }
  return JSON.stringify({
    ...profile,
    // Strip internal IDs for portability
    userId: undefined,
    licensing: { ...profile.licensing, organizationId: undefined },
  }, null, 2);
}

/**
 * Validate a cognitive profile schema.
 */
export function validateProfile(profile: Partial<CognitiveProfile>): string[] {
  const errors: string[] = [];

  if (!profile.version) errors.push('Missing version');
  if (!profile.identity?.displayName) errors.push('Missing display name');
  if (!profile.cognition) errors.push('Missing cognition data');
  if (!profile.communication) errors.push('Missing communication preferences');

  // Validate ranges
  if (profile.cognition) {
    for (const [category, values] of Object.entries(profile.cognition)) {
      if (category === 'energyPattern') continue;
      for (const [key, val] of Object.entries(values as Record<string, number>)) {
        if (typeof val !== 'number' || val < 0 || val > 100) {
          errors.push(`${category}.${key} must be 0-100, got ${val}`);
        }
      }
    }
  }

  return errors;
}
