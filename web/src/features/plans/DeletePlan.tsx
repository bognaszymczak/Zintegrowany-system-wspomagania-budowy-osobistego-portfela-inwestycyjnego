import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { humanizeError } from '@/api/client';
import { useDeleteChoice } from '@/api/hooks';
import { Icon } from '@/components/Icon';
import { Notice } from '@/components/Notice';

interface DeletePlanProps {
  planId: string;
  /** nazwa planu w pytaniu o potwierdzenie, np. „Mieszkanie” */
  name: string;
  /** wywoływane po usunięciu, strona pokazuje wtedy komunikat (karta znika z listy) */
  onDeleted: () => void;
}

/** Usuwanie planu z potwierdzeniem w tym samym miejscu, bez okna dialogowego przeglądarki */
export function DeletePlan({ planId, name, onDeleted }: DeletePlanProps) {
  const remove = useDeleteChoice();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // fokus na „Anuluj”, żeby przypadkowy Enter nie usunął planu
  useEffect(() => {
    if (confirming) cancelRef.current?.focus();
  }, [confirming]);

  const cancel = () => {
    setConfirming(false);
    setError(null);
    triggerRef.current?.focus();
  };

  const confirm = async () => {
    setError(null);
    try {
      await remove.mutateAsync(planId);
      onDeleted();
    } catch (e) {
      setError(humanizeError(e));
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && !remove.isPending) cancel();
  };

  return (
    <div className="delete-plan">
      <button
        ref={triggerRef}
        type="button"
        className="btn btn--secondary btn--compact btn--danger-text"
        aria-expanded={confirming}
        aria-controls={confirming ? panelId : undefined}
        aria-label={`Usuń plan ${name}`}
        onClick={() => setConfirming(true)}
        disabled={remove.isPending}
      >
        <Icon name="trash" size={18} />
        Usuń
      </button>

      {confirming ? (
        <div
          id={panelId}
          className="delete-plan__confirm"
          role="group"
          aria-label={`Potwierdzenie usunięcia planu ${name}`}
          onKeyDown={onKeyDown}
        >
          <p>
            Usunąć plan „{name}”? Tej operacji nie można cofnąć.
          </p>
          <div className="delete-plan__buttons">
            <button type="button" className="btn btn--danger btn--compact" onClick={confirm} disabled={remove.isPending}>
              {remove.isPending ? 'Usuwamy…' : 'Tak, usuń'}
            </button>
            <button
              ref={cancelRef}
              type="button"
              className="btn btn--secondary btn--compact"
              onClick={cancel}
              disabled={remove.isPending}
            >
              Anuluj
            </button>
          </div>
          {error ? <Notice tone="error">{error}</Notice> : null}
        </div>
      ) : null}
    </div>
  );
}
