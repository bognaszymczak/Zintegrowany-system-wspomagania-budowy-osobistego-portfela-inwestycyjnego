import { describe, expect, it } from 'vitest';
import type { SavedPlan } from '@/api/types';
import {
  formatSavedDate,
  goalLabel,
  plansCount,
  portfolioLabel,
  savingsLine,
  targetLine,
  weightChanges,
} from './describe';

const PLAN = { startPLN: 12_500, monthlyPLN: 650, years: 7, targetPLN: 100_000 };
const NBSP = '\u00a0';

describe('opisy zapisanego planu', () => {
  it('nazwa celu pochodzi z formularza', () => {
    expect(goalLabel('mieszkanie')).toBe('Mieszkanie');
    expect(goalLabel('poduszka')).toBe('Poduszka bezpieczeństwa');
  });

  it('data zapisu jest podawana w czasie polskim, także tuż po północy UTC', () => {
    expect(formatSavedDate('2026-11-03T12:00:00.000Z')).toBe('3.11.2026');
    // 23:30 UTC to już następny dzień w Polsce (zima +1 h)
    expect(formatSavedDate('2026-12-30T23:30:00.000Z')).toBe('31.12.2026');
    // latem różnica wynosi 2 godziny
    expect(formatSavedDate('2026-06-30T22:30:00.000Z')).toBe('1.07.2026');
    expect(formatSavedDate('nie-data')).toBe('nie-data');
  });

  it('linia celu z kwotą i bez', () => {
    expect(targetLine(PLAN)).toBe(`Cel: 100${NBSP}000${NBSP}zł za 7 lat`);
    expect(targetLine({ ...PLAN, targetPLN: null, years: 4 })).toBe('Horyzont: 4 lata, bez kwoty docelowej');
    expect(targetLine({ ...PLAN, targetPLN: 250_000, years: 12 })).toBe(`Cel: 250${NBSP}000${NBSP}zł za 12 lat`);
  });

  it('linia wpłat zaokrągla kwoty jak reszta aplikacji', () => {
    expect(savingsLine(PLAN)).toBe(`12${NBSP}500${NBSP}zł na start i 650${NBSP}zł miesięcznie`);
  });

  it('dostosowany portfel dostaje dopisek', () => {
    const base: Pick<SavedPlan, 'proposalName' | 'customized'> = { proposalName: 'Równowaga', customized: false };
    expect(portfolioLabel(base)).toBe('Równowaga');
    expect(portfolioLabel({ ...base, customized: true })).toBe('Równowaga (dostosowany)');
  });

  it.each([
    [0, '0 planów'],
    [1, '1 plan'],
    [2, '2 plany'],
    [4, '4 plany'],
    [5, '5 planów'],
    [12, '12 planów'],
    [14, '14 planów'],
    [22, '22 plany'],
    [25, '25 planów'],
  ])('liczba planów: %i → %s', (n, text) => {
    expect(plansCount(n)).toBe(text);
  });
});

describe('zmiany udziałów względem propozycji', () => {
  const BASE = [18, 15, 5, 20, 10, 15, 17];

  it('bez zmian suwaków nie ma różnic', () => {
    expect(weightChanges({ proposalId: 'L3-rownowaga', weights: BASE })).toEqual([]);
  });

  it('wymienia tylko instrumenty, których udział się zmienił, z wartością przed i po', () => {
    const changes = weightChanges({ proposalId: 'L3-rownowaga', weights: [20, 20, 6, 18, 8, 15, 13] });
    expect(changes.map((c) => c.id)).toEqual(['akcje-swiat', 'akcje-usa', 'akcje-em', 'obl-skarb', 'obl-korp', 'gotowka']);
    expect(changes[0]).toEqual({ id: 'akcje-swiat', name: 'Akcje świata', from: 18, to: 20 });
    expect(changes.at(-1)).toEqual({ id: 'gotowka', name: 'Gotówka (krótkie obligacje)', from: 17, to: 13 });
  });

  it('nieznana propozycja nie daje listy zmian', () => {
    expect(weightChanges({ proposalId: 'L9-nie-ma', weights: BASE })).toEqual([]);
  });
});
