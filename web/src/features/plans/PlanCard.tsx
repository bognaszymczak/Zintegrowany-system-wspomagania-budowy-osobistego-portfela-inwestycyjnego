import { Link } from 'react-router-dom';
import type { SavedPlan } from '@/api/types';
import { Icon } from '@/components/Icon';
import { Donut } from '@/components/charts/Donut';
import { GroupLegend } from '@/components/charts/GroupLegend';
import { afterYears } from '@/components/charts/geometry';
import { KvList, type KvItem } from '@/components/ui/Kv';
import { Pill } from '@/components/ui/Pill';
import { percentRound, zl } from '@/domain/portfolio/format';
import { DeletePlan } from './DeletePlan';
import { formatSavedDate, goalLabel, portfolioLabel, savingsLine, targetLine } from './describe';

/** Karta zapisanego planu na liście: cel, skład, najważniejsze liczby oraz przyciski „Zobacz” i „Usuń” */
export function PlanCard({ plan, onDeleted }: { plan: SavedPlan; onDeleted: (name: string) => void }) {
  const name = goalLabel(plan.goal);
  const headingId = `plan-${plan.id}`;
  const { targetPLN, years } = plan.plan;

  const items: KvItem[] = [
    { label: 'Portfel', value: portfolioLabel(plan) },
    { label: 'Profil', value: `${plan.profileName} (${plan.level} z 5)` },
    { label: 'Poziom ryzyka', value: `${plan.sri} z 7, ${plan.sriWord}` },
    { label: `Typowy wynik ${afterYears(years)}`, value: zl(plan.medianPLN) },
  ];
  if (targetPLN !== null && plan.goalProbability !== null) {
    items.push({ label: `Szansa na ${zl(targetPLN, 1000)}`, value: percentRound(plan.goalProbability) });
  }

  return (
    <article className="plan-card" aria-labelledby={headingId}>
      <header className="plan-card__head">
        <div>
          <p className="plan-card__date">Zapisano {formatSavedDate(plan.savedAt)}</p>
          <h2 id={headingId}>{name}</h2>
          <p className="plan-card__goal">{targetLine(plan.plan)}</p>
        </div>
        {plan.withinLimits ? null : <Pill tone="amber">Poza limitami profilu</Pill>}
      </header>

      <div className="plan-card__mix">
        <Donut totals={plan.groupTotals} size={112} />
        <GroupLegend totals={plan.groupTotals} />
      </div>

      <KvList items={items} dense />
      <p className="plan-card__savings">{savingsLine(plan.plan)}</p>

      <div className="plan-card__actions">
        <Link to={`/plany/${plan.id}`} className="btn btn--primary btn--compact" aria-label={`Zobacz plan ${name}`}>
          Zobacz plan
          <Icon name="arrowRight" size={18} strokeWidth={2.2} />
        </Link>
        <DeletePlan planId={plan.id} name={name} onDeleted={() => onDeleted(name)} />
      </div>
    </article>
  );
}
