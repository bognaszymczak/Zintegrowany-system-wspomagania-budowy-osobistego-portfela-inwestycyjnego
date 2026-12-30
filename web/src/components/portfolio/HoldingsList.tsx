import { MAX_WEIGHT } from '@/domain/portfolio/engine';
import { INSTRUMENTS, colorOf } from '@/domain/portfolio/instruments';

/** Siedem instrumentów z udziałami: kolor grupy, nazwa, pasek i procent */
export function HoldingsList({ weights }: { weights: readonly number[] }) {
  return (
    <ul className="holdings">
      {INSTRUMENTS.map((instrument, index) => {
        const weight = weights[index] ?? 0;
        return (
          <li key={instrument.id}>
            <span className="holdings__swatch" style={{ background: colorOf(index) }} aria-hidden="true" />
            <div className="holdings__text">
              <b>{instrument.name}</b>
              <span>{instrument.sub}</span>
            </div>
            <span className="holdings__bar" aria-hidden="true">
              <i style={{ width: `${(weight / MAX_WEIGHT) * 100}%`, background: colorOf(index) }} />
            </span>
            <b className="holdings__pct">{weight}%</b>
          </li>
        );
      })}
    </ul>
  );
}
