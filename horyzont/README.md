# Horyzont — prototyp systemu wspomagania budowy osobistego portfela inwestycyjnego

Praca inżynierska, Uniwersytet WSB Merito Poznań. Aplikacja prowadzi użytkownika przez ścieżkę:

**strona startowa → konto → formularz wstępny (5 kroków) → profil → 3 propozycje portfeli → szczegóły → suwaki → ocena ryzyka (ML) → zapis wyboru**

To narzędzie edukacyjne: pokazuje przykładowe portfele i symulacje, **nie jest doradztwem inwestycyjnym**.
Wyniki z przeszłości nie gwarantują wyników w przyszłości (ten komunikat jest też na każdym ekranie).

```
horyzont/
├── web/    front: React 19 + TypeScript + Vite (działa sam, na atrapach danych)
├── api/    backend: Python + FastAPI + SQLAlchemy (SQLite lub PostgreSQL)
└── .vscode/  ustawienia i lista polecanych rozszerzeń dla VS Code
```

---

## 1. Szybki start (front, bez backendu) — 5 minut

Potrzebujesz tylko [Node.js](https://nodejs.org) w wersji 20 lub 22 (LTS).

```bash
cd web
npm install
npm run dev
```

Otwórz http://localhost:5173. Domyślnie aplikacja działa na **atrapach danych** (`VITE_USE_MOCKS=true`),
więc nie potrzebuje serwera ani bazy — to najwygodniejszy tryb do prezentacji.

* W formularzu jest link **„Uzupełnij przykładowe odpowiedzi (demo)”** (widoczny w trybie dev/atrap) — przeskakuje całą ankietę.
* Konto demonstracyjne (podpowiedź jest na ekranie konta, jest też przycisk wpisujący dane): `demo@horyzont.pl` / `demo-haslo-12345`.

| Polecenie (w `web/`) | Do czego |
|---|---|
| `npm run dev` | serwer developerski z odświeżaniem na żywo |
| `npm test` | testy jednostkowe (Vitest) |
| `npm run typecheck` | sprawdzenie typów TypeScript |
| `npm run build` | wersja produkcyjna do katalogu `dist/` (najpierw sprawdza typy) |
| `npm run format` | formatowanie kodu (Prettier) |

---

## 2. Czy można używać VS Code? Tak — i jakie rozszerzenia

VS Code jest tu idealny (jedno okno na front i backend). Otwórz **cały katalog `horyzont`**
(*File → Open Folder*). VS Code sam zaproponuje zainstalowanie rozszerzeń z `.vscode/extensions.json` — kliknij „Install”.

Poza rozszerzeniami zainstaluj osobno: **Node.js 20/22 LTS** i **Python 3.11 lub nowszy** (to programy, nie rozszerzenia).

| Rozszerzenie | Po co |
|---|---|
| **Prettier** (`esbenp.prettier-vscode`) | formatuje TypeScript/CSS przy zapisie (reguły w `web/.prettierrc`) |
| **Vitest** (`vitest.explorer`) | uruchamianie testów frontu z panelu bocznego |
| **Python** + **Pylance** (`ms-python.python`, `ms-python.vscode-pylance`) | podpowiedzi i testy backendu |
| **Ruff** (`charliermarsh.ruff`) | kontrola stylu i formatowanie Pythona |
| **REST Client** (`humao.rest-client`) | wysyłanie zapytań z pliku `api/requests.http` jednym kliknięciem |
| **SQLTools** + sterownik SQLite (`mtxr.sqltools`, `mtxr.sqltools-driver-sqlite`) | podgląd tabel w pliku `api/horyzont.db` |
| **Code Spell Checker** + polski słownik | podkreśla literówki w komentarzach i tekstach (opcjonalne) |

Wskazówki: dwa terminale obok siebie (jeden `web/`, drugi `api/`); interpreter Pythona wybierz poleceniem
*Python: Select Interpreter* → `api/.venv`; wersję TypeScriptu z projektu VS Code zaproponuje sam (zatwierdź).

---

## 3. Formularz wstępny — najważniejszy ekran

Pięć kroków, około 3 minut: **1 Cel i czas · 2 Sytuacja · 3 Ryzyko · 4 Wiedza · 5 Preferencje**.
Nie pytamy o PESEL, numer konta ani dokładne zarobki — kwota startowa i miesięczna są w przedziałach (jedyna dokładna liczba to opcjonalna kwota celu).

Co formularz umie:

* **Walidacja po polsku** (Zod): „Dalej” sprawdza tylko pola bieżącego kroku, ramka z błędem, fokus na pierwszym błędnym polu.
* **Autozapis szkicu** w przeglądarce — można zamknąć kartę i wrócić na ten sam krok (napis „Zapisywanie…” / „Zapisano automatycznie”).
* **Nawigacja z lewego panelu**: wracasz do poprzednich kroków, kroki przed Tobą są zablokowane.
* **Pytania o ryzyko „w złotówkach”**: suwak spadku −10…−40% pokazuje, ile to zł przy Twojej kwocie startowej.
* **Uwagi o spójności** (np. „brak poduszki bezpieczeństwa”), mini-quiz z odpowiedzią „Nie wiem”, wykluczające się odpowiedzi („Nic z tego”).
* **Dostępność**: natywne pola radio/checkbox (strzałki, Tab, czytniki ekranu), fokus na nagłówku po zmianie kroku, układ na telefonie od 375 px.

### Jak formularz trafia do bazy (ścieżka danych)

```
OnboardingForm.onValid                      web/src/features/onboarding/OnboardingForm.tsx
  → toProfileRequest(values)                .../onboarding/request.ts      (nazwy pól formularza → kontrakt API)
  → useSubmitProfile()                      web/src/api/hooks.ts
  → endpoints.submitProfile()               web/src/api/endpoints.ts       → POST /api/profile
       ├─ VITE_USE_MOCKS=true   → web/src/mocks/handlers/profile.ts        (atrapa, w przeglądarce)
       └─ VITE_USE_MOCKS=false  → api/app/routers/profile.py              (FastAPI)
                                    → Pydantic ProfileRequest  (api/app/schemas.py — sprawdza kształt i dozwolone wartości)
                                    → compute_profile()        (api/app/services/profile.py — punktacja)
                                    → tabela `profiles`        (api/app/db/models.py — odpowiedzi + wynik + wersja reguł)
```

### Punktacja profilu (poziomy 1–5: od „Bardzo ostrożny” do „Odważny”)

Trzy wyniki cząstkowe (1–5): **zdolność** (poduszka, dochód, raty), **tolerancja** (akceptowany spadek, reakcja, preferencja)
i **horyzont**. Poziom = **najostrożniejszy z nich**. Dwa „bezpieczniki”: kto sprzedałby wszystko po spadku, nie ma tolerancji
powyżej 2; cel „poduszka bezpieczeństwa” obniża profil do 1. Wiedza (quiz) **nie podnosi** poziomu ryzyka — wpływa tylko na to, jak
tłumaczymy wyniki. Użytkownik może przesunąć poziom o jeden w górę lub w dół na ekranie profilu.
Punktacja jest napisana dwa razy (TypeScript w przeglądarce, Python na serwerze) i **sprawdzana tymi samymi testami**, m.in. testem
monotoniczności: pogorszenie jednej odpowiedzi nigdy nie może podnieść profilu.

### Pliki formularza

| Plik | Rola |
|---|---|
| `web/src/domain/questionnaire.ts` | treść pytań, odpowiedzi i quizu (jedno źródło prawdy) |
| `web/src/features/onboarding/schema.ts` | walidacja Zod i typ `FormValues` |
| `web/src/features/onboarding/steps.ts` | które pola należą do którego kroku |
| `web/src/features/onboarding/OnboardingForm.tsx` | kreator: stan, nawigacja, wysyłka |
| `web/src/features/onboarding/steps/*`, `fields/*` | ekrany kroków i pola (radio, suwak, kwota…) |
| `web/src/features/onboarding/consistency.ts`, `draft.ts` | uwagi o spójności, autozapis |
| `web/src/domain/profile.ts` | punktacja profilu |

---

## 4. Architektura w czterech zasadach (dlatego łatwo podpiąć API i bazy)

1. **Przeglądarka rozmawia tylko z własnym backendem** (`/api/...`). Nigdy z giełdowymi API — klucze są tylko w `api/.env`.
2. **Jedno miejsce na zapytania sieciowe**: `web/src/api/` (`client.ts` → `endpoints.ts` → `hooks.ts`). Komponenty nie znają `fetch`.
3. **Kontrakt najpierw**: kształty danych są w `web/src/api/types.ts` i **identyczne** w `api/app/schemas.py`;
   test `api/tests/test_contract_parity.py` czyta pliki TypeScript i porównuje nazwy pól z Pythonem.
4. **Dane rynkowe żyją w naszej bazie**: zadanie `jobs/ingest.py` pobiera notowania raz na dobę, endpointy czytają wyłącznie z bazy.
   Limity darmowych API i ich awarie nie wpływają na użytkowników.

Silnik obliczeń (statystyki portfela, projekcja wartości, szansa na cel, skala ryzyka 1–7, scenariusze kryzysowe) jest czystą logiką
bez Reacta, bazy i sieci — działa w przeglądarce (`web/src/domain/portfolio/engine.ts`) i na serwerze (`api/app/services/engine.py`),
z **tymi samymi liczbami w testach**. Błędy API mają jeden format `{ "code", "message", "fields"? }`, a sesja to ciasteczko `httpOnly`.

---

## 5. Gdzie podłączyć API i bazy danych

| Chcę… | Gdzie | Co zrobić |
|---|---|---|
| przełączyć front z atrap na prawdziwy backend | `web/.env` | `VITE_USE_MOCKS=false`; w trybie dev Vite przekazuje `/api` do `http://localhost:8000` (`VITE_DEV_API_TARGET`) |
| dodać nowy endpoint | `web/src/api/{types,endpoints,hooks}.ts` oraz `api/app/{schemas.py,routers/}` | typ → funkcja → hook → model Pydantic → router (`main.py` dołącza routery); test zgodności wskaże rozjazd nazw |
| podpiąć własną bazę | `api/.env` → `DATABASE_URL`; tabele: `api/app/db/models.py`; zapytania: tylko `api/app/repository.py` | SQLite → PostgreSQL: `pip install "psycopg[binary]"`, `DATABASE_URL=postgresql+psycopg://…`; na produkcji migracje (Alembic) zamiast automatycznego tworzenia tabel |
| pobierać notowania i kursy | `api/app/providers/{alpha_vantage,nbp,fred}.py`, `api/app/jobs/ingest.py` | klucze w `api/.env` (`ALPHA_VANTAGE_API_KEY`, `FRED_API_KEY`); `python -m app.jobs.ingest --fetch`; na serwerze uruchamiać cronem raz na dobę |
| zmienić listę funduszy/ETF-ów | `ETF_SYMBOLS` w `ingest.py`, `api/app/services/instruments.py`, `web/src/domain/portfolio/instruments.ts` | siedem instrumentów jest w kontrakcie — zmiana liczby wymaga zmiany w obu językach |
| wyliczać założenia (μ, σ, korelacje, scenariusze) z danych | `api/app/services/estimation.py` | `python -m app.jobs.ingest --recompute` zapisuje nowe „zdjęcie” założeń w tabeli `assumptions_snapshots` |
| **podłączyć prawdziwy model ML** (ekran oceny ryzyka) | `api/app/services/risk_model.py` → `get_risk_model()`, zmienna `RISK_MODEL_PATH` | zaimplementuj `RiskModel` (`loss_probability(...)` + nazwa, wersja, zbiór treningowy, wiarygodność); ekran sam pokaże `kind: "ml"` i Waszą notę o wiarygodności. Dziś działa model zastępczy (rozkład t-Studenta z mnożnikiem „klimatu rynku”) i **ekran mówi o tym wprost** |
| zmienić wykresy | `web/src/components/charts/*` | wykresy są własnym SVG bez bibliotek; komponenty dostają zwykłe dane (serie liczb), więc przejście na Recharts/ECharts to wymiana pojedynczych komponentów z tego katalogu |
| przechowywać klucze | `api/.env` | **nigdy** w `web/` — wszystko z prefiksem `VITE_` trafia do przeglądarki i jest publiczne |
| wdrożyć | `api/.env`: `APP_ENV=prod`, `COOKIE_SECURE=true`, `ALLOW_DEMO_DATA=false`, `CORS_ORIGINS=…` | `npm run build` → serwer plików statycznych z `web/dist`; backend za HTTPS |

---

## 6. Uruchomienie backendu (opcjonalne — front działa bez niego)

```bash
cd api
python -m venv .venv
# Windows:       .venv\Scripts\activate
# macOS / Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env              # Windows: copy .env.example .env
python -m app.jobs.ingest --demo-seed
uvicorn app.main:app --reload --port 8000
```

* Próbnik wszystkich endpointów: http://localhost:8000/docs (tylko przy `APP_ENV=dev`). Gotowe zapytania: `api/requests.http` (REST Client).
* `--demo-seed` zapisuje do bazy **przykładową, wygenerowaną** historię rynku i konto `demo@horyzont.pl` — ekrany uczciwie opisują dane jako przykładowe.
  Działa tylko przy `APP_ENV=dev` (konto demo ma jawne hasło).
* Potem w `web/.env` ustaw `VITE_USE_MOCKS=false` i uruchom `npm run dev` — formularz zacznie zapisywać profile w bazie.

Testy backendu: `cd api && pytest`. Pliki `test_api.py` (cały przepływ przez HTTP z prawdziwą tymczasową bazą) wymagają zainstalowanych
bibliotek z `requirements.txt` — bez nich są pomijane.

---

## 7. Co zrobiłem, krok po kroku

1. **Analiza wstępu pracy** i zadań: dane od użytkownika, klauzule prawne, diagram ścieżki, źródła danych, 3 propozycje portfeli, pomysły „na sprzedaż”.
2. **Szkic ekranów** (8 plansz) zgodny ze ścieżką: start → konto + formularz → 3 portfele → wybór → suwaki → ocena ryzyka.
3. **Decyzja o technologii**: React + TypeScript + Vite; cztery zasady z punktu 4, żeby API, bazy i wykresy dało się podpinać bez przepisywania ekranów.
4. **Szkielet projektu** i system wyglądu (kolory, odstępy, typografia jako zmienne CSS), układ ekranów, dostępność (skip-link, fokus, kontrast).
5. **Warstwa API i atrapy**: jedna funkcja `api()`, katalog endpointów, hooki TanStack Query, atrapy zwracające dokładnie takie dane jak backend.
6. **Formularz wstępny** (najpierw logika, potem wygląd): treść pytań → punktacja profilu z testami → walidacja Zod → kroki i pola → autozapis →
   mapowanie na kontrakt → wysyłka hookiem. Sprawdzone w przeglądarce na komputerze i na szerokości telefonu.
7. **Silnik obliczeń portfela** i **3 propozycje × 5 poziomów ryzyka** (każda mieści się w granicach swojego profilu — pilnują tego testy).
8. **Pozostałe ekrany**: strona startowa, konto, profil, propozycje, szczegóły z historią, suwaki z żywą oceną limitów, ocena ryzyka, strony prawne (wersje robocze).
9. **Wykresy w SVG**: pierścień składu, historia, wachlarz prognozy, wodospad zmian, udział w ryzyku, „N na 100”, skala 1–7.
10. **Backend FastAPI**: konta i sesje (hasła algorytmem scrypt, w bazie tylko skrót), formularz, propozycje, ocena ryzyka, zapis wyboru, dane rynkowe,
    zadanie pobierające dane, wymienny model ML. Silnik przepisany na Pythona **bez numpy**, żeby liczby zgadzały się z TypeScriptem co do ostatniej cyfry.
11. **Test zgodności front ↔ backend** (nazwy pól, dozwolone wartości, stałe liczbowe) oraz testy całego API.
12. **Konfiguracja VS Code** i ten opis.

---

## 8. Co zostało sprawdzone, a czego nie — uczciwie

Środowisko, w którym powstał kod, **nie miało dostępu do rejestrów npm i PyPI** (blokada sieci). Dlatego:

| Sprawdzone | Jak |
|---|---|
| Logika frontu: punktacja profilu, silnik, propozycje, walidacja formularza, atrapy (179 testów) | własny uruchamiacz testów + zgodność liczb z backendem |
| Wygląd i przejście całej ścieżki, w tym 5-krokowy formularz | prawdziwa przeglądarka (Chromium), komputer i 375 px, brak błędów w konsoli |
| Logika backendu: punktacja, silnik, propozycje, ocena ryzyka, symulacja, estymacja, hasła, ustawienia, źródła danych (223 testy) | `pytest` |
| Zgodność kontraktu front ↔ backend | test czytający pliki TypeScript, sprawdzony „testem mutacyjnym” (celowe rozjazdy są wykrywane) |

| **Nie** uruchomione w tym środowisku | Co zrobić u siebie |
|---|---|
| prawdziwe `npm install`, `npm run build`, `npm test` (Vitest) i typy z prawdziwych bibliotek (react-hook-form, TanStack Query, React Router) — używałem zamienników tych bibliotek | `cd web && npm install && npm run typecheck && npm test && npm run build` |
| warstwa HTTP i bazy backendu (FastAPI, SQLAlchemy) — kod przeszedł kompilację i kontrolę stylu, ale nie był uruchomiony; testy `api/tests/test_api.py` są gotowe | `cd api && pip install -r requirements.txt && pytest` — **zacznij od `tests/test_api.py`** |
| `ingest --fetch` na żywych API (Alpha Vantage, NBP, FRED) | uruchom najpierw dla jednego instrumentu i obejrzyj wynik w bazie |

Znane ograniczenia prototypu: model oceny ryzyka jest **zastępczy** (rozkład t-Studenta), nie uczenie maszynowe;
dane w trybie demo są wygenerowane (ekrany to mówią); inflacja i oprocentowanie lokat w `--fetch` mają jeszcze przykładowy przebieg (TODO w `ingest.py`);
brak ekranu ustawień konta (pobranie i usunięcie danych — dziś na wniosek, zapisane w polityce prywatności);
zapis do PDF działa przez drukowanie z przeglądarki; **strony prawne (regulamin, prywatność, cookies) to wersje robocze** wymagające przeglądu prawnika.

## 9. Pomysły na dalszy rozwój pracy

* wytrenować prawdziwy model ryzyka (cechy: zmienność, momentum, VIX, krzywa rentowności z FRED; etykieta: strata powyżej progu w horyzoncie) i podpiąć go w `risk_model.py`;
* pełne dane: inflacja z GUS (BDL) i stopy lokat z NBP; przeliczenie funduszy UCITS na złote;
* ekran ustawień konta (eksport i usunięcie danych), migracje Alembic, wdrożenie z HTTPS;
* porównanie propozycji z własnym portfelem użytkownika, powiadomienia o potrzebie zbilansowania.
