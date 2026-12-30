/** Mock bazy profili: zapamiętuje profile z POST /profile, żeby kolejne zapytania (propozycje, ocena ryzyka, zapisane plany) znały plan użytkownika. */
import type { ProfileResponse } from '@/api/types';
import type { Plan } from '@/domain/plan';
import type { RiskLevel } from '@/domain/profiles';
import type { GoalValue } from '@/domain/questionnaire';
import { readJson, writeJson } from './store';

const KEY = 'horyzont.mock.profiles';

/** Plan zastępczy, gdy pamięć przeglądarki została wyczyszczona, a identyfikator profilu jeszcze działa */
export const FALLBACK_PLAN: Plan = { startPLN: 12_500, monthlyPLN: 650, years: 7, targetPLN: 100_000 };
const FALLBACK_GOAL: GoalValue = 'mieszkanie';

export interface StoredProfile {
  level: RiskLevel;
  plan: Plan;
  goal: GoalValue;
}

/** Profile trzymamy w localStorage, tak samo jak zapisane wybory, które się do nich odwołują */
export function rememberProfile(profile: ProfileResponse, goal: GoalValue): void {
  const all = readJson<Record<string, StoredProfile>>('local', KEY, {});
  all[profile.profileId] = { level: profile.level, plan: profile.plan, goal };
  writeJson('local', KEY, all);
}

export function recallProfile(profileId: string): StoredProfile | null {
  const stored = readJson<Record<string, StoredProfile>>('local', KEY, {})[profileId];
  if (stored) return stored;
  // „mock-L3-…”: poziom profilu jest zapisany w identyfikatorze
  const match = /^mock-L([1-5])-/.exec(profileId);
  return match ? { level: Number(match[1]) as RiskLevel, plan: FALLBACK_PLAN, goal: FALLBACK_GOAL } : null;
}
