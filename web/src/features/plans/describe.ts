/** Teksty o zapisanym planie składane z danych API, osobno od komponentów, żeby dało się je testować */
import type { SavedPlan } from '@/api/types';
import { yearsLabel } from '@/components/charts/geometry';
import type { Plan } from '@/domain/plan';
import { zl } from '@/domain/portfolio/format';
import { INSTRUMENTS } from '@/domain/portfolio/instruments';
import { findProposal } from '@/domain/portfolio/proposals';
import { GOAL_OPTIONS, labelOf, type GoalValue } from '@/domain/questionnaire';

/** „Mieszkanie”, „Emerytura”: nazwa celu z formularza */
export const goalLabel = (goal: GoalValue): string => labelOf(GOAL_OPTIONS, goal);

const SAVED_AT = new Intl.DateTimeFormat('pl-PL', {
  timeZone: 'Europe/Warsaw',
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
});

/** „2026-11-03T12:00:00.000Z” → „3.11.2026” (data w Polsce, nie w UTC) */
export function formatSavedDate(iso: string): string {
  const moment = new Date(iso);
  return Number.isNaN(moment.getTime()) ? iso : SAVED_AT.format(moment);
}

/** „Cel: 100 000 zł za 7 lat” albo „Horyzont: 7 lat, bez kwoty docelowej” */
export function targetLine(plan: Plan): string {
  return plan.targetPLN !== null
    ? `Cel: ${zl(plan.targetPLN, 1000)} za ${yearsLabel(plan.years)}`
    : `Horyzont: ${yearsLabel(plan.years)}, bez kwoty docelowej`;
}

/** „12 500 zł na start i 650 zł miesięcznie” */
export function savingsLine(plan: Plan): string {
  return `${zl(plan.startPLN, 100)} na start i ${zl(plan.monthlyPLN, 50)} miesięcznie`;
}

/** Nazwa propozycji, z dopiskiem, gdy użytkownik zmieniał udziały suwakami */
export function portfolioLabel(plan: Pick<SavedPlan, 'proposalName' | 'customized'>): string {
  return plan.customized ? `${plan.proposalName} (dostosowany)` : plan.proposalName;
}

/** „1 plan”, „2 plany”, „5 planów”, „12 planów”, „22 plany” */
export function plansCount(n: number): string {
  if (n === 1) return '1 plan';
  const last = n % 10;
  const lastTwo = n % 100;
  return last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14) ? `${n} plany` : `${n} planów`;
}

export interface WeightChange {
  id: string;
  name: string;
  /** udział w gotowej propozycji (w punktach procentowych) */
  from: number;
  /** udział w planie użytkownika */
  to: number;
}

/** Instrumenty, w których udział różni się od gotowej propozycji (pusta lista, gdy plan nie był zmieniany) */
export function weightChanges(plan: Pick<SavedPlan, 'proposalId' | 'weights'>): WeightChange[] {
  const proposal = findProposal(plan.proposalId);
  if (!proposal) return [];
  return INSTRUMENTS.flatMap((instrument, index) => {
    const from = proposal.weights[index] ?? 0;
    const to = plan.weights[index] ?? 0;
    return from === to ? [] : [{ id: instrument.id, name: instrument.name, from, to }];
  });
}
