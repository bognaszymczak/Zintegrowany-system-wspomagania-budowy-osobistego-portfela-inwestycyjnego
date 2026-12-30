import { formatDatePl } from '@/domain/dates';

interface DataNoteProps {
  /** data danych rynkowych (ISO) */
  asOf: string;
  /** do kiedy wynik jest aktualny (ISO) */
  validUntil?: string;
  /** dodatkowe zdanie przed datami */
  children?: string;
}

/** Drobny druk pod wynikami: data danych i termin ważności */
export function DataNote({ asOf, validUntil, children }: DataNoteProps) {
  return (
    <p className="datanote">
      {children ?? 'Przykład do analizy, nie zalecenie.'}{' '}
      {validUntil
        ? `Ważne do ${formatDatePl(validUntil)} (dane z ${formatDatePl(asOf)}).`
        : `Dane z ${formatDatePl(asOf)}.`}
    </p>
  );
}
