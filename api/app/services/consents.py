"""Oświadczenia i zgody wymagane przy zakładaniu konta (osobno od routera, żeby dało się je testować bez serwera).
Konto tylko dla osób pełnoletnich (18+):
- Regulamin to umowa, a osoby poniżej 18 lat mają ograniczoną zdolność do czynności prawnych (Kodeks cywilny, art. 15 i 17)
- zgody opcjonalne (e-maile, statystyki) wymagałyby od osób poniżej 16 lat zgody rodzica (RODO, art. 8, w Polsce próg to 16 lat)
- pytania o dochody, raty i inwestowanie są przygotowane dla dorosłych
To oświadczenie, a nie weryfikacja wieku (zamiast daty urodzenia lub PESEL, minimalizacja danych).
Dowód złożenia to data w `users.accepted_terms_at` (db/models.py).
"""

from ..errors import ApiError
from ..schemas import RegisterRequest

ADULT_REQUIRED_MESSAGE = "Z Horyzontu mogą korzystać wyłącznie osoby pełnoletnie. Aby założyć konto, potwierdź, że masz ukończone 18 lat."
CONSENT_REQUIRED_MESSAGE = (
    "Aby założyć konto, zaakceptuj Regulamin i potwierdź, że rozumiesz, czym jest to narzędzie."
)


def ensure_required_consents(body: RegisterRequest) -> None:
    """Rzuca ApiError (422), gdy brakuje któregoś z obowiązkowych oświadczeń, pełnoletność sprawdzana jest pierwsza"""
    if not body.adult_confirmed:
        raise ApiError(422, "adult_required", ADULT_REQUIRED_MESSAGE, ["adultConfirmed"])
    if not (body.accept_terms and body.accept_simulation):
        raise ApiError(422, "consent_required", CONSENT_REQUIRED_MESSAGE, ["acceptTerms", "acceptSimulation"])
