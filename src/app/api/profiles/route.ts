// ============================================================
// Cognitive Profile API Route
// ============================================================

import { NextRequest } from 'next/server';
import { createEmptyProfile, validateProfile } from '@/lib/schemas/cognitive-profile';
import type { CognitiveProfile } from '@/types';

// In-memory store for MVP
const profileStore = new Map<string, CognitiveProfile>();

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const userId = searchParams.get('userId') || 'demo-user';

  const profile = profileStore.get(userId);
  if (!profile) {
    return Response.json({ profile: null });
  }

  return Response.json({ profile });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId = 'demo-user', profileData } = body;

    if (profileData) {
      // Update existing profile
      const errors = validateProfile(profileData);
      if (errors.length > 0) {
        return Response.json({ errors }, { status: 400 });
      }
      profileData.metadata.updatedAt = new Date().toISOString();
      profileStore.set(userId, profileData);
      return Response.json({ profile: profileData });
    }

    // Create new profile
    const profile = createEmptyProfile(userId);
    profileStore.set(userId, profile);
    return Response.json({ profile });
  } catch (error) {
    console.error('Profile API error:', error);
    return Response.json({ error: 'Failed to save profile' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId = 'demo-user', updates } = body;

    const existing = profileStore.get(userId);
    if (!existing) {
      return Response.json({ error: 'Profile not found' }, { status: 404 });
    }

    const updated = deepMerge(existing as unknown as Record<string, unknown>, updates) as unknown as CognitiveProfile;
    updated.metadata.updatedAt = new Date().toISOString();

    const errors = validateProfile(updated);
    if (errors.length > 0) {
      return Response.json({ errors }, { status: 400 });
    }

    profileStore.set(userId, updated);
    return Response.json({ profile: updated });
  } catch (error) {
    console.error('Profile update error:', error);
    return Response.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}

function deepMerge(target: Record<string, unknown>, source: Record<string, unknown>): Record<string, unknown> {
  const result = { ...target };
  for (const key of Object.keys(source)) {
    if (
      source[key] &&
      typeof source[key] === 'object' &&
      !Array.isArray(source[key]) &&
      target[key] &&
      typeof target[key] === 'object'
    ) {
      result[key] = deepMerge(
        target[key] as Record<string, unknown>,
        source[key] as Record<string, unknown>,
      );
    } else {
      result[key] = source[key];
    }
  }
  return result;
}
