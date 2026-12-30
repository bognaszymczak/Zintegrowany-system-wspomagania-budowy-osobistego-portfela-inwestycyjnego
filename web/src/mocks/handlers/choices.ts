import { ApiError } from '@/api/client';
import type { SaveChoiceRequest, SavedChoice, SavedPlan, SavedPlansResponse } from '@/api/types';
import { checkLimits, groupTotals, isValidWeights, portfolioMetrics } from '@/domain/portfolio/engine';
import { findProposal } from '@/domain/portfolio/proposals';
import { profileByLevel } from '@/domain/profiles';
import type { MockRoute } from '../router';
import { recallProfile, type StoredProfile } from '../profileStore';
import { readJson, writeJson } from '../store';
import { currentUserId } from './auth';
import { assumptionsAt } from './market';

/** Mock zapisanych wyborów (przycisk „Zapisz ten wybór” na ekranie oceny), odpowiednik tabeli `choices` */
const KEY = 'horyzont.mock.choices';

/** Wybór razem z właścicielem, żeby konta w jednej przeglądarce nie widziały swoich planów nawzajem */
interface StoredChoice extends SavedChoice {
  userId: string | null;
}

const stored = () => readJson<StoredChoice[]>('local', KEY, []);

/** Wybory zalogowanego użytkownika, bez zapisanego właściciela (starsze wpisy) liczą się jako gościa */
const ownChoices = () => stored().filter((choice) => (choice.userId ?? null) === currentUserId());

export function saveChoice(body: unknown, now: Date = new Date()): SavedChoice {
  const b = (body ?? {}) as Partial<SaveChoiceRequest>;
  const profile = typeof b.profileId === 'string' ? recallProfile(b.profileId) : null;
  if (!profile) {
    throw new ApiError(404, 'profile_not_found', 'Nie znaleziono profilu. Wypełnij formularz jeszcze raz.');
  }
  const proposal = typeof b.proposalId === 'string' ? findProposal(b.proposalId) : null;
  const bad: string[] = [];
  if (!proposal || Math.abs(proposal.level - profile.level) > 1 || proposal.level !== b.level) bad.push('proposalId');
  if (!Array.isArray(b.weights) || !isValidWeights(b.weights)) bad.push('weights');
  if (bad.length > 0 || !proposal || !Array.isArray(b.weights)) {
    throw new ApiError(422, 'validation_error', 'Wysłane dane są niepoprawne.', bad);
  }

  const choice: SavedChoice = {
    id: `choice-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    profileId: b.profileId as string,
    level: proposal.level,
    proposalId: proposal.id,
    weights: b.weights,
    savedAt: now.toISOString(),
  };
  writeJson('local', KEY, [...stored(), { ...choice, userId: currentUserId() }]);
  return choice;
}

export function deleteChoice(id: unknown): void {
  const all = stored();
  const mine = ownChoices();
  if (typeof id !== 'string' || !mine.some((c) => c.id === id)) {
    throw new ApiError(404, 'not_found', 'Nie znaleziono zapisanego wyboru.');
  }
  writeJson(
    'local',
    KEY,
    all.filter((c) => c.id !== id),
  );
}

/** Zapisany wybór z liczbami policzonymi tak samo jak karty propozycji, ale dla udziałów użytkownika */
export function buildSavedPlan(choice: SavedChoice, profile: StoredProfile, now: Date = new Date()): SavedPlan {
  const a = assumptionsAt(now);
  const riskProfile = profileByLevel(choice.level);
  const metrics = portfolioMetrics(choice.weights, profile.plan, a);
  const proposal = findProposal(choice.proposalId);
  return {
    id: choice.id,
    profileId: choice.profileId,
    savedAt: choice.savedAt,
    goal: profile.goal,
    level: choice.level,
    profileName: riskProfile.name,
    plan: profile.plan,
    proposalId: choice.proposalId,
    proposalName: proposal?.name ?? choice.proposalId,
    weights: choice.weights,
    groupTotals: groupTotals(choice.weights),
    customized: proposal !== null && choice.weights.some((w, i) => w !== proposal.weights[i]),
    sri: metrics.sri,
    sriWord: metrics.sriWord,
    medianPLN: metrics.median,
    p10PLN: metrics.p10,
    p90PLN: metrics.p90,
    worstYear: metrics.worstYear,
    goalProbability: metrics.goalProbability,
    annualCost: metrics.annualCost,
    withinLimits: checkLimits(metrics, riskProfile).ok,
    asOf: a.asOf,
  };
}

/** Plany zalogowanego użytkownika od najnowszego (wybory bez znanego profilu są pomijane) */
export function listPlans(now: Date = new Date()): SavedPlansResponse {
  const newestFirst = ownChoices()
    .map((choice, index) => ({ choice, index }))
    .sort((x, y) => y.choice.savedAt.localeCompare(x.choice.savedAt) || y.index - x.index);
  return {
    plans: newestFirst.flatMap(({ choice }) => {
      const profile = recallProfile(choice.profileId);
      return profile ? [buildSavedPlan(choice, profile, now)] : [];
    }),
  };
}

export function getPlan(id: unknown, now: Date = new Date()): SavedPlan {
  const choice = typeof id === 'string' ? ownChoices().find((c) => c.id === id) : undefined;
  const profile = choice ? recallProfile(choice.profileId) : null;
  if (!choice || !profile) {
    throw new ApiError(404, 'not_found', 'Nie znaleziono zapisanego wyboru.');
  }
  return buildSavedPlan(choice, profile, now);
}

export const choiceRoutes: MockRoute[] = [
  { method: 'POST', path: '/choices', latencyMs: 400, handler: ({ body }) => saveChoice(body) },
  { method: 'GET', path: '/choices', latencyMs: 500, handler: () => listPlans() },
  { method: 'GET', path: '/choices/:id', latencyMs: 400, handler: ({ params }) => getPlan(params?.id) },
  { method: 'DELETE', path: '/choices/:id', latencyMs: 250, handler: ({ params }) => deleteChoice(params?.id) },
];
