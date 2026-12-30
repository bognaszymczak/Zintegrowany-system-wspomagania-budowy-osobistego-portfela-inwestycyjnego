import { beforeEach, describe, expect, it } from 'vitest';
import { ApiError } from '@/api/client';
import { evaluateProposals, findProposal } from '@/domain/portfolio/proposals';
import { toProfileRequest } from '@/features/onboarding/request';
import { DEMO_VALUES } from '@/features/onboarding/schema';
import { FALLBACK_PLAN, rememberProfile } from '../profileStore';
import { matchPath } from '../router';
import { removeKey, writeJson } from '../store';
import { SESSION_KEY } from './auth';
import { choiceRoutes, deleteChoice, getPlan, listPlans, saveChoice } from './choices';
import { assumptionsAt } from './market';
import { buildProfileResponse } from './profile';

const body = {
  profileId: 'mock-L3-test',
  level: 3,
  proposalId: 'L3-rownowaga',
  weights: [18, 15, 5, 20, 10, 15, 17],
};

const statusOf = (fn: () => unknown): number => {
  try {
    fn();
  } catch (error) {
    return (error as ApiError).status;
  }
  return 0;
};

const signInAs = (userId: string | null) =>
  userId ? writeJson('session', SESSION_KEY, userId) : removeKey('session', SESSION_KEY);

beforeEach(() => {
  removeKey('local', 'horyzont.mock.choices');
  signInAs(null);
});

describe('mock zapisu wyboru', () => {
  it('zapisuje wybór i zwraca go z identyfikatorem oraz datą', () => {
    const saved = saveChoice(body, new Date('2026-11-03T12:00:00Z'));
    expect(saved.id.startsWith('choice-')).toBe(true);
    expect(saved.savedAt).toBe('2026-11-03T12:00:00.000Z');
    expect(saved.weights).toEqual(body.weights);
    expect(saved.proposalId).toBe('L3-rownowaga');
    expect('userId' in saved).toBe(false);
  });

  it('można go cofnąć; druga próba cofnięcia tego samego wyboru → 404', () => {
    const saved = saveChoice(body);
    expect(() => deleteChoice(saved.id)).not.toThrow();
    expect(statusOf(() => deleteChoice(saved.id))).toBe(404);
  });

  it('odrzuca niepoprawne udziały (suma ≠ 100) i obcą propozycję', () => {
    expect(statusOf(() => saveChoice({ ...body, weights: [10, 10, 10, 10, 10, 10, 10] }))).toBe(422);
    expect(statusOf(() => saveChoice({ ...body, proposalId: 'L5-wzrost' }))).toBe(422);
    expect(statusOf(() => saveChoice({ ...body, proposalId: 'nie-ma-takiej' }))).toBe(422);
  });

  it('nieznany profil → 404', () => {
    expect(statusOf(() => saveChoice({ ...body, profileId: 'cos-innego' }))).toBe(404);
    expect(statusOf(() => saveChoice(null))).toBe(404);
  });

  it('trasy: POST, GET (lista i jeden plan) oraz DELETE pod /choices', () => {
    expect(choiceRoutes.map((r) => `${r.method} ${r.path}`)).toEqual([
      'POST /choices',
      'GET /choices',
      'GET /choices/:id',
      'DELETE /choices/:id',
    ]);
  });
});

describe('mock listy zapisanych planów', () => {
  const now = new Date('2026-11-03T12:00:00Z');

  it('nowy użytkownik nie ma planów', () => {
    expect(listPlans(now)).toEqual({ plans: [] });
  });

  it('plany są od najnowszego, z celem i planem oszczędzania zapisanymi przy profilu', () => {
    const profile = buildProfileResponse(toProfileRequest({ ...DEMO_VALUES, goal: 'emerytura' }), now);
    rememberProfile(profile, 'emerytura');
    const first = saveChoice({ ...body, profileId: profile.profileId }, new Date('2026-11-01T10:00:00Z'));
    const second = saveChoice(
      { ...body, profileId: profile.profileId, proposalId: 'L3-wzrost', weights: [24, 20, 6, 13, 7, 15, 15] },
      new Date('2026-11-02T10:00:00Z'),
    );

    const { plans } = listPlans(now);
    expect(plans.map((p) => p.id)).toEqual([second.id, first.id]);
    expect(plans.map((p) => p.proposalName)).toEqual(['Wzrost', 'Równowaga']);
    expect(plans[0]).toMatchObject({ goal: 'emerytura', level: 3, profileName: 'Zrównoważony', plan: profile.plan });
    expect(plans[0]!.asOf).toBe('2026-11-03');
  });

  it('liczby planu są takie same jak na karcie propozycji, a zmienione suwaki oznaczają plan jako dostosowany', () => {
    const saved = saveChoice(body);
    const card = evaluateProposals(3, FALLBACK_PLAN, assumptionsAt(now)).find((p) => p.id === 'L3-rownowaga')!;
    const plan = getPlan(saved.id, now);
    expect(plan.customized).toBe(false);
    expect(plan.sri).toBe(card.metrics.sri);
    expect(plan.medianPLN).toBe(card.metrics.median);
    expect(plan.groupTotals).toEqual(card.groupTotals);
    expect(plan.withinLimits).toBe(card.withinLimits);

    const changed = saveChoice({ ...body, weights: [20, 20, 6, 18, 8, 15, 13] });
    expect(getPlan(changed.id, now).customized).toBe(true);
  });

  it('poziom po korekcie użytkownika zostaje przy planie', () => {
    const proposal = findProposal('L4-rownowaga')!;
    const saved = saveChoice({ ...body, level: 4, proposalId: proposal.id, weights: proposal.weights });
    expect(getPlan(saved.id, now)).toMatchObject({ level: 4, profileName: 'Dynamiczny', customized: false });
  });

  it('usunięty plan znika z listy, a jego podgląd daje 404', () => {
    const keep = saveChoice(body);
    const drop = saveChoice({ ...body, proposalId: 'L3-stabilnosc', weights: [10, 9, 3, 27, 13, 14, 24] });
    deleteChoice(drop.id);
    expect(listPlans(now).plans.map((p) => p.id)).toEqual([keep.id]);
    expect(statusOf(() => getPlan(drop.id, now))).toBe(404);
    expect(statusOf(() => getPlan(undefined, now))).toBe(404);
  });

  it('każde konto widzi tylko swoje plany i nie usunie cudzych', () => {
    signInAs('u-ania');
    const anias = saveChoice(body);
    signInAs('u-bartek');
    expect(listPlans(now).plans).toEqual([]);
    expect(statusOf(() => getPlan(anias.id, now))).toBe(404);
    expect(statusOf(() => deleteChoice(anias.id))).toBe(404);

    signInAs('u-ania');
    expect(listPlans(now).plans.map((p) => p.id)).toEqual([anias.id]);
  });

  it('plan bez znanego profilu jest pomijany na liście', () => {
    const orphan = saveChoice(body);
    removeKey('local', 'horyzont.mock.profiles');
    expect(listPlans(now).plans).toHaveLength(1);
    // identyfikator „mock-L3-…” pozwala odtworzyć poziom, więc plan nadal się pokazuje
    expect(getPlan(orphan.id, now).level).toBe(3);
  });
});

describe('dopasowanie ścieżek z parametrami', () => {
  it('wyciąga parametry i odrzuca niezgodne ścieżki', () => {
    expect(matchPath('/choices/:id', '/choices/abc-1')).toEqual({ id: 'abc-1' });
    expect(matchPath('/choices/:id', '/choices/a%20b')).toEqual({ id: 'a b' });
    expect(matchPath('/choices', '/choices')).toEqual({});
    expect(matchPath('/choices/:id', '/choices')).toBeNull();
    expect(matchPath('/choices/:id', '/choices/')).toBeNull();
    expect(matchPath('/choices/:id', '/proposals/abc')).toBeNull();
    expect(matchPath('/choices', '/choices/abc')).toBeNull();
  });
});
