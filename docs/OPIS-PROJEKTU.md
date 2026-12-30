# Horyzont: szczegółowy opis projektu (formularz, plany, architektura, podłączanie API i bazy)

> Krótka instrukcja uruchomienia jest w pliku [README.md](../README.md) w katalogu głównym.

Praca inżynierska, Uniwersytet WSB Merito Poznań. Aplikacja prowadzi użytkownika przez ścieżkę:

**strona startowa → konto → formularz wstępny (5 kroków) → profil → 3 propozycje portfeli → szczegóły → suwaki → ocena ryzyka (ML) → zapis wyboru → Moje plany**

To narzędzie edukacyjne: pokazuje przykładowe portfele i symulacje, **nie jest doradztwem inwestycyjnym**.
Wyniki z przeszłości nie gwarantują wyników w przyszłości (ten komunikat jest też na każdym ekranie).

```
horyzont/
├── web/      front: React 19 + TypeScript + Vite (działa sam, na atrapach danych)
├── api/      backend: Python + FastAPI + SQLAlchemy (SQLite lub PostgreSQL)
├── docs/     ten opis
└── .vscode/  ustawienia i lista polecanych rozszerzeń dla VS Code
```

---

## 1. Szybki start (front, bez backendu)

Potrzebny jest tylko [Node.js](https://nodejs.org) w wersji 20 lub 22 (LTS).

```bash
cd web
npm install
npm run dev
```

Aplikacja otwiera się pod adresem http://localhost:5173. Domyślnie działa na **atrapach danych**: nie trzeba żadnej konfiguracji
(żadnego pliku `.env`), nie potrzebuje serwera ani bazy. To najwygodniejszy tryb do prezentacji.
Prawdziwy backend włącza się jawnie: `VITE_USE_MOCKS=false` (patrz punkty 6 i 7).

* W formularzu jest link „Uzupełnij przykładowe odpowiedzi (demo)” (widoczny w trybie dev i atrap), który wypełnia całą ankietę.
* Konto demonstracyjne (podpowiedź jest na ekranie konta, jest też przycisk wpisujący dane): `demo@horyzont.pl` / `demo-haslo-12345`.
* W trybie atrap konta, profile i zapisane plany są w `localStorage` przeglądarki, więc po odświeżeniu strony zostają. Zalogowanie jest w `sessionStorage` i kończy się z zamknięciem karty.

| Polecenie (w `web/`) | Do czego |
|---|---|
| `npm run dev` | serwer developerski z odświeżaniem na żywo |
| `npm test` | testy jednostkowe (Vitest) |
| `npm run typecheck` | sprawdzenie typów TypeScript |
| `npm run build` | wersja produkcyjna w katalogu `dist/` (najpierw sprawdza typy) |
| `npm run format` | formatowanie kodu (Prettier) |

### Gdy coś nie działa

| Objaw | Co zrobić |
|---|---|
| PowerShell: „wykonywanie skryptów jest wyłączone w tym systemie” | w terminalu VS Code przełączyć powłokę na **Command Prompt** (strzałka obok „+” w panelu terminala) albo raz wpisać `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| `npm` / `node` „nie jest rozpoznawane” | zainstalować Node.js LTS, **zamknąć i otworzyć VS Code ponownie**, sprawdzić `node -v` |
| port 5173 zajęty | Vite sam wybierze następny i wypisze adres w terminalu |
| biała strona | F12, zakładka Console, odczytać czerwone komunikaty |
| „Nie udało się połączyć z serwerem” | w `web/.env` jest `VITE_USE_MOCKS=false`, a backend nie działa: usunąć tę linię albo uruchomić backend (punkt 7) |
| błąd podczas `npm install`, `npm run typecheck` lub `npm test` | przeczytać **cały** komunikat z terminala, zwykle wskazuje plik i linię |

---

## 2. VS Code i rozszerzenia

VS Code nadaje się tu dobrze, bo jedno okno obsługuje front i backend. Należy otworzyć **cały katalog `horyzont`**
(*File → Open Folder*). VS Code sam zaproponuje instalację rozszerzeń z `.vscode/extensions.json`.

Poza rozszerzeniami trzeba zainstalować osobno **Node.js 20/22 LTS** i **Python 3.11 lub nowszy** (to programy, nie rozszerzenia).

| Rozszerzenie | Po co |
|---|---|
| **Prettier** (`esbenp.prettier-vscode`) | formatuje TypeScript i CSS przy zapisie (reguły w `web/.prettierrc`) |
| **Vitest** (`vitest.explorer`) | uruchamianie testów frontu z panelu bocznego |
| **Python** + **Pylance** (`ms-python.python`, `ms-python.vscode-pylance`) | podpowiedzi i testy backendu |
| **Ruff** (`charliermarsh.ruff`) | kontrola stylu i formatowanie Pythona |
| **REST Client** (`humao.rest-client`) | wysyłanie zapytań z pliku `api/requests.http` jednym kliknięciem |
| **SQLTools** + sterownik SQLite (`mtxr.sqltools`, `mtxr.sqltools-driver-sqlite`) | podgląd tabel w pliku `api/horyzont.db` |
| **Code Spell Checker** + polski słownik | podkreśla literówki w komentarzach i tekstach (opcjonalne) |

Wygodnie jest mieć dwa terminale obok siebie (jeden w `web/`, drugi w `api/`). Interpreter Pythona wybiera się poleceniem
*Python: Select Interpreter* → `api/.venv`, a wersję TypeScriptu z projektu VS Code zaproponuje sam.

---

## 3. Formularz wstępny

Pięć kroków, około 3 minut: **1 Cel i czas · 2 Sytuacja · 3 Ryzyko · 4 Wiedza · 5 Preferencje**.
Formularz nie pyta o PESEL, numer konta ani dokładne zarobki. Kwota startowa i miesięczna są w przedziałach (jedyna dokładna liczba to opcjonalna kwota celu).

Co formularz potrafi:

* **Walidacja po polsku** (Zod): „Dalej” sprawdza tylko pola bieżącego kroku, błędne pole dostaje ramkę, a fokus trafia na pierwsze z nich.
* **Autozapis szkicu** w przeglądarce: kartę można zamknąć i wrócić na ten sam krok (napis „Zapisywanie…” / „Zapisano automatycznie”).
* **Nawigacja z lewego panelu**: można wracać do poprzednich kroków, kroki dalsze są zablokowane.
* **Pytania o ryzyko „w złotówkach”**: suwak spadku od -10% do -40% pokazuje, ile to zł przy podanej kwocie startowej.
* **Uwagi o spójności** (np. „brak poduszki bezpieczeństwa”), mini-quiz z odpowiedzią „Nie wiem”, wykluczające się odpowiedzi („Nic z tego”).
* **Dostępność**: natywne pola radio i checkbox (strzałki, Tab, czytniki ekranu), fokus na nagłówku po zmianie kroku, układ na telefonie od 375 px.

### Jak formularz trafia do bazy (ścieżka danych)

```
OnboardingForm.onValid                      web/src/features/onboarding/OnboardingForm.tsx
  → toProfileRequest(values)                .../onboarding/request.ts      (nazwy pól formularza → kontrakt API)
  → useSubmitProfile()                      web/src/api/hooks.ts
  → endpoints.submitProfile()               web/src/api/endpoints.ts       → POST /api/profile
       ├─ domyślnie (atrapy)    → web/src/mocks/handlers/profile.ts        (atrapa, w przeglądarce)
       └─ VITE_USE_MOCKS=false  → api/app/routers/profile.py               (FastAPI)
                                    → Pydantic ProfileRequest  (api/app/schemas.py: kształt i dozwolone wartości)
                                    → compute_profile()        (api/app/services/profile.py: punktacja)
                                    → tabela `profiles`        (api/app/db/models.py: odpowiedzi, wynik, wersja reguł)
```

### Punktacja profilu (poziomy 1-5: od „Bardzo ostrożny” do „Odważny”)

Trzy wyniki cząstkowe (1-5): **zdolność** (poduszka, dochód, raty), **tolerancja** (akceptowany spadek, reakcja, preferencja)
i **horyzont**. Poziom to **najostrożniejszy z nich**. Dwa „bezpieczniki”: kto sprzedałby wszystko po spadku, nie ma tolerancji
powyżej 2, a cel „poduszka bezpieczeństwa” obniża profil do 1. Wiedza (quiz) **nie podnosi** poziomu ryzyka, wpływa tylko na to, jak
tłumaczone są wyniki. Użytkownik może przesunąć poziom o jeden w górę lub w dół na ekranie profilu.
Punktacja jest napisana dwa razy (TypeScript w przeglądarce, Python na serwerze) i **sprawdzana tymi samymi testami**, m.in. testem
monotoniczności: pogorszenie jednej odpowiedzi nigdy nie może podnieść profilu.

### Zakładanie konta: oświadczenia i zgody (w tym 18+)

| Pole w formularzu konta | Wymagane | Po co |
|---|---|---|
| „Mam ukończone 18 lat” (`adultConfirmed`) | tak | Horyzont jest dla osób pełnoletnich |
| Regulamin i Polityka prywatności (`acceptTerms`) | tak | umowa o korzystanie z narzędzia |
| „To narzędzie do nauki i symulacji, nie doradztwo” (`acceptSimulation`) | tak | świadomość charakteru narzędzia |
| E-maile o nowościach (`marketingOptIn`) | nie | dobrowolna zgoda, do wycofania w każdej chwili |

**Dlaczego 18+.** Żaden przepis nie zakazuje wprost małoletnim korzystania z takiego narzędzia, ale wymóg pełnoletności to ostrożna i powszechna praktyka
serwisów finansowych, uzasadniona trzema rzeczami: (1) regulamin jest umową, a osoby w wieku 13-17 lat mają ograniczoną zdolność do czynności prawnych
(Kodeks cywilny, art. 15 i 17: do ważności umowy zwykle potrzebna jest zgoda rodzica; czy korzystanie z usługi online to „drobna sprawa życia
codziennego” z art. 20, trzeba oceniać osobno w każdym przypadku); (2) zgody dobrowolne (e-maile, statystyki) wymagałyby od osób poniżej 16 lat zgody
rodzica (RODO, art. 8; w Polsce próg to 16 lat); (3) pytania o dochody, raty i inwestowanie są pisane z myślą o dorosłych.
Ostateczne brzmienie oświadczenia i regulaminu warto uzgodnić z prawnikiem.

**Jak to działa.** Pole jest w formularzu (`web/src/pages/AuthPage.tsx`), walidacja w `web/src/features/auth/schema.ts` (stała `MIN_AGE`),
a **ten sam wymóg sprawdza backend** (`api/app/services/consents.py`), bo przeglądarkę da się ominąć, serwera nie. Bez oświadczenia konto nie powstaje
(odpowiedź 422 z kodem `adult_required`, także gdy starszy front w ogóle nie wysyła tego pola). Data złożenia oświadczeń zapisuje się przy koncie
(`users.accepted_terms_at`) jako dowód. To **oświadczenie, a nie weryfikacja wieku**: aplikacja celowo nie pyta o datę urodzenia ani PESEL (zasada
minimalizacji danych w RODO). Te same słowa powtarzają Regulamin i Polityka prywatności (`web/src/pages/InfoPage.tsx`).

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

## 4. Moje plany: zapisane wybory

Ekran oceny ryzyka kończy się przyciskiem „Zapisz ten wybór”. Zapisane portfele zbiera zakładka **Moje plany**, dostępna z nagłówka
(po zalogowaniu; w trybie atrap od razu) oraz z przycisku „Zobacz moje plany” po zapisie.

| Adres | Plik | Co pokazuje |
|---|---|---|
| `/plany` | `web/src/pages/PlansPage.tsx` | konto (imię, e-mail, liczba planów), przycisk „Dodaj kolejny plan”, karty planów (cel, skład, poziom ryzyka, typowy wynik, szansa na cel), usuwanie, pusty stan |
| `/plany/:planId` | `web/src/pages/PlanDetailPage.tsx` | pełny podgląd jednego planu: „Twój wybór krok po kroku” (profil, wybrany portfel, zmiany udziałów), skład, liczby i limity, ocena ryzyka tego planu, usuwanie, wydruk |

Funkcje:

* **Przeglądanie.** Lista pokazuje wszystkie plany zalogowanego użytkownika, najnowszy pierwszy. Podgląd planu odtwarza cały wybór: odpowiedzi profilu,
  wybraną propozycję, własne zmiany udziałów (`customized`) i pełną ocenę ryzyka (te same bloki co na ekranie oceny, wspólny komponent `AssessmentReport`).
* **Usuwanie.** Z listy i z podglądu, po potwierdzeniu w tym samym miejscu (bez okna dialogowego przeglądarki). Fokus ustawia się na „Anuluj”, klawisz Escape
  zamyka pytanie, a komunikat „Usunięto plan…” trafia do obszaru `role="status"` (ogłaszany czytnikom ekranu). Usunięcie kasuje zapisany wybór.
* **Dodaj kolejny plan** (ekran oceny, lista, podgląd). Hook `useStartNewPlan` zapisuje ostatnie odpowiedzi jako szkic formularza, czyści stan ścieżki
  (profil, wybrany portfel, udziały) i otwiera formularz od kroku 1 z wypełnionymi odpowiedziami. Wystarczy zmienić to, co różni nowy plan. Każde
  wypełnienie tworzy nowy profil, więc poprzednie plany się nie zmieniają.
* **Dostęp tylko do własnych planów.** Cudzy lub nieistniejący plan zwraca 404 `not_found` (tak samo przy podglądzie i usuwaniu), brak logowania zwraca 401.

### Model danych

Schemat bazy nie wymagał zmian. Każde wypełnienie formularza tworzy wiersz w `profiles`, a zapisany plan to wiersz w `choices` (profil, poziom, propozycja,
udziały, data) razem z profilem, do którego należy. W bazie nie ma zapisanych wyników obliczeń: ryzyko, typowy wynik, zakres, szansa na cel i limity są
liczone przy każdym otwarciu na **bieżących założeniach rynkowych** tym samym silnikiem co karty propozycji i ekran oceny, więc liczby zgadzają się
na wszystkich ekranach (testy porównują je ze sobą). Przy planie widać datę danych (`asOf`).

### Endpointy

| Zapytanie | Odpowiedź |
|---|---|
| `GET /api/choices` | `{ "plans": SavedPlan[] }`, najnowszy pierwszy; pusta lista nie wymaga danych rynkowych |
| `GET /api/choices/{id}` | `SavedPlan`; 404 `not_found` dla cudzego lub nieistniejącego planu |
| `POST /api/choices` | zapis wyboru (jak dotąd): 201 z `SavedChoice` |
| `DELETE /api/choices/{id}` | 204; 404 `not_found` dla cudzego lub nieistniejącego planu |

`SavedPlan` zawiera: `id`, `profileId`, `savedAt`, `goal`, `level`, `profileName`, `plan` (`startPLN`, `monthlyPLN`, `years`, `targetPLN`), `proposalId`,
`proposalName`, `weights`, `groupTotals`, `customized`, a do tego liczby: `sri`, `sriWord`, `medianPLN`, `p10PLN`, `p90PLN`, `worstYear`,
`goalProbability`, `annualCost`, `withinLimits` i `asOf`. Gdy w bazie nie ma danych rynkowych, a `ALLOW_DEMO_DATA=false`, niepusta lista i podgląd zwracają 503
`market_data_missing` (tak jak propozycje).

### Ścieżka danych (lista)

```
PlansPage                                   web/src/pages/PlansPage.tsx
  → useSavedPlans()                         web/src/api/hooks.ts
  → endpoints.getChoices()                  web/src/api/endpoints.ts       → GET /api/choices
       ├─ domyślnie (atrapy)    → web/src/mocks/handlers/choices.ts        (localStorage, osobno dla każdego konta atrapy)
       └─ VITE_USE_MOCKS=false  → api/app/routers/choices.py               (FastAPI)
                                    → repository.list_choices_of()         (api/app/repository.py: wybory z profilami)
                                    → saved_plan_response()                (api/app/services/responses.py: liczby planu)
                                    → tabele `choices` i `profiles`        (api/app/db/models.py)
```

### Pliki

| Plik | Rola |
|---|---|
| `web/src/features/plans/PlanCard.tsx`, `DeletePlan.tsx` | karta planu i usuwanie z potwierdzeniem |
| `web/src/features/plans/describe.ts` | teksty planu: cel, data, wpłaty, nazwa portfela, zmiany udziałów, liczba planów po polsku |
| `web/src/features/plans/useStartNewPlan.ts` | start kolejnego planu |
| `web/src/components/portfolio/AssessmentReport.tsx`, `HoldingsList.tsx` | bloki wspólne z ekranami oceny i szczegółów portfela |
| `web/src/api/{types,endpoints,hooks}.ts` | `SavedPlan`, `getChoices`, `getChoice`, `useSavedPlans`, `useSavedPlan`, `useDeleteChoice` |
| `web/src/mocks/handlers/choices.ts`, `mocks/profileStore.ts` | atrapy: lista, podgląd, usuwanie, osobno dla każdego konta atrapy |
| `api/app/routers/choices.py` | endpointy planów |
| `api/app/repository.py` | `list_choices_of`, `get_choice_of` (tylko własne wybory) |
| `api/app/services/responses.py` | `saved_plan_response`: liczby planu bez dostępu do bazy (łatwe do testowania) |
| `api/app/schemas.py` | `SavedPlan`, `SavedPlansResponse` (zgodność z TypeScriptem pilnuje `test_contract_parity.py`) |

---

## 5. Architektura w czterech zasadach (dlatego łatwo podpiąć API i bazy)

1. **Przeglądarka rozmawia tylko z własnym backendem** (`/api/...`), nigdy z giełdowymi API. Klucze są tylko w `api/.env`.
2. **Jedno miejsce na zapytania sieciowe**: `web/src/api/` (`client.ts` → `endpoints.ts` → `hooks.ts`). Komponenty nie znają `fetch`.
3. **Kontrakt najpierw**: kształty danych są w `web/src/api/types.ts` i **identyczne** w `api/app/schemas.py`;
   test `api/tests/test_contract_parity.py` czyta pliki TypeScript i porównuje nazwy pól z Pythonem.
4. **Dane rynkowe żyją w bazie projektu**: zadanie `jobs/ingest.py` pobiera notowania raz na dobę, a endpointy czytają wyłącznie z bazy.
   Limity darmowych API i ich awarie nie wpływają na użytkowników.

Silnik obliczeń (statystyki portfela, projekcja wartości, szansa na cel, skala ryzyka 1-7, scenariusze kryzysowe) jest czystą logiką
bez Reacta, bazy i sieci. Działa w przeglądarce (`web/src/domain/portfolio/engine.ts`) i na serwerze (`api/app/services/engine.py`),
z **tymi samymi liczbami w testach**. Błędy API mają jeden format `{ "code", "message", "fields"? }`, a sesja to ciasteczko `httpOnly`.

---

## 6. Gdzie podłączyć API i bazy danych

| Cel | Gdzie | Co zrobić |
|---|---|---|
| przełączyć front z atrap na prawdziwy backend | `web/.env` | `VITE_USE_MOCKS=false`; w trybie dev Vite przekazuje `/api` do `http://localhost:8000` (`VITE_DEV_API_TARGET`) |
| dodać nowy endpoint | `web/src/api/{types,endpoints,hooks}.ts` oraz `api/app/{schemas.py,routers/}` | typ → funkcja → hook → model Pydantic → router (`main.py` dołącza routery); test zgodności wskaże rozjazd nazw |
| podpiąć własną bazę | `api/.env` → `DATABASE_URL`; tabele: `api/app/db/models.py`; zapytania: tylko `api/app/repository.py` | SQLite → PostgreSQL: `pip install "psycopg[binary]"`, `DATABASE_URL=postgresql+psycopg://…`; na produkcji migracje (Alembic) zamiast automatycznego tworzenia tabel |
| pobierać notowania i kursy | `api/app/providers/{alpha_vantage,nbp,fred}.py`, `api/app/jobs/ingest.py` | klucze w `api/.env` (`ALPHA_VANTAGE_API_KEY`, `FRED_API_KEY`); `python -m app.jobs.ingest --fetch`; na serwerze uruchamiać cronem raz na dobę |
| zmienić listę funduszy i ETF-ów | `ETF_SYMBOLS` w `ingest.py`, `api/app/services/instruments.py`, `web/src/domain/portfolio/instruments.ts` | siedem instrumentów jest w kontrakcie, więc zmiana liczby wymaga zmiany w obu językach |
| wyliczać założenia (μ, σ, korelacje, scenariusze) z danych | `api/app/services/estimation.py` | `python -m app.jobs.ingest --recompute` zapisuje nowe „zdjęcie” założeń w tabeli `assumptions_snapshots` |
| **podłączyć prawdziwy model ML** (ekran oceny ryzyka) | `api/app/services/risk_model.py` → `get_risk_model()`, zmienna `RISK_MODEL_PATH` | zaimplementować `RiskModel` (`loss_probability(...)` oraz nazwa, wersja, zbiór treningowy, wiarygodność); ekran sam pokaże `kind: "ml"` i notę o wiarygodności. Dziś działa model zastępczy (rozkład t-Studenta z mnożnikiem „klimatu rynku”), a ekran mówi o tym wprost |
| zmienić, co pokazują Moje plany | `api/app/services/responses.py` (`saved_plan_response`), `web/src/features/plans/*`, `web/src/pages/{PlansPage,PlanDetailPage}.tsx` | nowe pole planu: najpierw `SavedPlan` w `schemas.py` i `types.ts`, potem odpowiedź i ekran |
| zmienić wykresy | `web/src/components/charts/*` | wykresy są własnym SVG bez bibliotek, a komponenty dostają zwykłe dane (serie liczb), więc przejście na Recharts lub ECharts to wymiana pojedynczych komponentów z tego katalogu |
| przechowywać klucze | `api/.env` | **nigdy** w `web/`: wszystko z prefiksem `VITE_` trafia do przeglądarki i jest publiczne |
| wdrożyć | `api/.env`: `APP_ENV=prod`, `COOKIE_SECURE=true`, `ALLOW_DEMO_DATA=false`, `CORS_ORIGINS=…` | `npm run build` → serwer plików statycznych z `web/dist`; backend za HTTPS |

---

## 7. Uruchomienie backendu (opcjonalne, front działa bez niego)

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
* `--demo-seed` zapisuje do bazy **przykładową, wygenerowaną** historię rynku i konto `demo@horyzont.pl`, a ekrany uczciwie opisują dane jako przykładowe.
  Działa tylko przy `APP_ENV=dev` (konto demo ma jawne hasło).
* Potem w katalogu `web/` trzeba skopiować `.env.example` jako `.env` (Windows: `copy .env.example .env`), zmienić w nim linię na `VITE_USE_MOCKS=false`
  i uruchomić ponownie `npm run dev` (Vite czyta plik `.env` tylko przy starcie). Formularz zacznie zapisywać profile w bazie, a Moje plany będą brane z bazy.
  Zalogować się można na konto `demo@horyzont.pl` (hasło `demo-haslo-12345`, to samo co w trybie atrap) albo założyć własne.

Testy backendu: `cd api && pytest`. Pliki `test_api.py` (cały przepływ przez HTTP z prawdziwą tymczasową bazą) wymagają zainstalowanych
bibliotek z `requirements.txt`, bez nich są pomijane.

### Serwer na jednym komputerze (np. komputer kolegi)

Front łączy się **wyłącznie z adresem backendu** (`/api`), a backend z bazą. Dlatego „serwer” to komputer z uruchomionym folderem `api/`
(baza SQLite to plik `api/horyzont.db` w tym folderze). Gdy baza ma być osobnym serwerem (np. PostgreSQL), jej adres trafia tylko do
`api/.env` (`DATABASE_URL`), a po stronie frontu nic się nie zmienia.

**Na komputerze-serwerze** (wszystko z folderu `api/`; front i backend muszą pochodzić z tej samej wersji repozytorium):

```bash
python -m venv .venv
.venv\Scripts\activate                              # macOS / Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env                              # zostaje APP_ENV=dev i COOKIE_SECURE=false
pytest                                              # najpierw sprawdzenie, czy testy przechodzą
python -m app.jobs.ingest --demo-seed               # dane przykładowe + konto demo
uvicorn app.main:app --host 0.0.0.0 --port 8000     # 0.0.0.0 = dostępny dla innych komputerów w sieci
```

Przy pierwszym uruchomieniu Python musi dostać zgodę w zaporze Windows (sieć prywatna). Adres komputera pokazuje `ipconfig`
(„Adres IPv4”, np. `192.168.0.23`). Sprawdzenie z innego komputera: `http://192.168.0.23:8000/api/health` → `{"status":"ok"}`.
Komputer musi być włączony i nie może się usypiać.

**We froncie** (`web/.env`, skopiowany z `.env.example`):

```
VITE_USE_MOCKS=false
VITE_DEV_API_TARGET=http://192.168.0.23:8000
```

Potem trzeba zatrzymać `npm run dev` (Ctrl+C) i uruchomić ponownie, bo Vite czyta `.env` tylko przy starcie. `VITE_API_BASE_URL` zostaje jako `/api`:
przeglądarka rozmawia z własnym adresem, a Vite przekazuje zapytania dalej. Gdyby front wołał adres serwera wprost, ciasteczko sesji
nie przechodziłoby między różnymi adresami i logowanie przestałoby działać. Powrót do trybu bez serwera (plan B na prezentację):
usunięcie linii `VITE_USE_MOCKS=false` i restart.

**Wariant „na pokaz”:** komputer-serwer uruchamia też front (`cd web`, `npm install`, `npm run dev -- --host`, w `web/.env` tylko
`VITE_USE_MOCKS=false`; backend może zostać na domyślnym `127.0.0.1`), a inne osoby w tej samej sieci otwierają `http://192.168.0.23:5173`
w przeglądarce, bez instalowania czegokolwiek. Zapora może zapytać o Node.js, wtedy trzeba zezwolić.

**Uwagi:** adres `192.168…` działa tylko w jednej sieci (Wi-Fi, uczelnia). Gdy komputery są w różnych sieciach, można użyć prywatnej sieci
(np. Tailscale) albo tunelu (np. Cloudflare Tunnel). Dopóki działa tryb `dev` (konto demo z publicznym hasłem, otwarty `/docs`),
**port nie powinien być otwarty na routerze do internetu**. Adres IP komputera może się zmienić po restarcie routera. Na prawdziwym serwerze:
`APP_ENV=prod`, `COOKIE_SECURE=true`, `ALLOW_DEMO_DATA=false`, front zbudowany z `VITE_USE_MOCKS=false` i podawany pod tym samym adresem co `/api` (HTTPS).

---

## 8. Etapy prac

1. **Analiza wstępu pracy** i zadań: dane od użytkownika, klauzule prawne, diagram ścieżki, źródła danych, 3 propozycje portfeli, pomysły „na sprzedaż”.
2. **Szkic ekranów** (8 plansz) zgodny ze ścieżką: start → konto + formularz → 3 portfele → wybór → suwaki → ocena ryzyka.
3. **Decyzja o technologii**: React + TypeScript + Vite i cztery zasady z punktu 5, żeby API, bazy i wykresy dało się podpinać bez przepisywania ekranów.
4. **Szkielet projektu** i system wyglądu (kolory, odstępy, typografia jako zmienne CSS), układ ekranów, dostępność (skip-link, fokus, kontrast).
5. **Warstwa API i atrapy**: jedna funkcja `api()`, katalog endpointów, hooki TanStack Query, atrapy zwracające dokładnie takie dane jak backend.
6. **Formularz wstępny** (najpierw logika, potem wygląd): treść pytań → punktacja profilu z testami → walidacja Zod → kroki i pola → autozapis →
   mapowanie na kontrakt → wysyłka hookiem. Sprawdzony w przeglądarce na komputerze i na szerokości telefonu.
7. **Silnik obliczeń portfela** i **3 propozycje × 5 poziomów ryzyka** (każda mieści się w granicach swojego profilu, pilnują tego testy).
8. **Pozostałe ekrany**: strona startowa, konto, profil, propozycje, szczegóły z historią, suwaki z żywą oceną limitów, ocena ryzyka, strony prawne (wersje robocze).
9. **Wykresy w SVG**: pierścień składu, historia, wachlarz prognozy, wodospad zmian, udział w ryzyku, „N na 100”, skala 1-7.
10. **Backend FastAPI**: konta i sesje (hasła algorytmem scrypt, w bazie tylko skrót), formularz, propozycje, ocena ryzyka, zapis wyboru, dane rynkowe,
    zadanie pobierające dane, wymienny model ML. Silnik przepisany na Pythona **bez numpy**, żeby liczby zgadzały się z TypeScriptem co do ostatniej cyfry.
11. **Test zgodności front ↔ backend** (nazwy pól, dozwolone wartości, stałe liczbowe) oraz testy całego API.
12. **Konfiguracja VS Code** i ten opis.
13. **Kontrola „pierwszego uruchomienia na czysto”** (bez pliku `.env`): aplikacja startuje na atrapach, bez błędów w konsoli;
    usunięto zewnętrzne czcionki (RODO) i przepisano teksty o prywatności tak, by nie obiecywały funkcji, których jeszcze nie ma.
14. **Moje plany**: lista zapisanych wyborów, podgląd planu z pełną oceną ryzyka, usuwanie z potwierdzeniem i „Dodaj kolejny plan” (punkt 4). Endpointy
    `GET /api/choices` i `GET /api/choices/{id}`, atrapy z podziałem na konta, testy backendu i frontu, sprawdzenie w przeglądarce na szerokości komputera i telefonu (375 px),
    w trybie atrap i na prawdziwym backendzie.

---

## 9. Co zostało sprawdzone, a czego nie

Prace i testy prowadzono w środowisku Linux (Node 22, Python 3.13, Chrome 159).

| Sprawdzone | Jak |
|---|---|
| Logika frontu: punktacja profilu, silnik, propozycje, walidacja formularza, atrapy, opisy planów (209 testów) | `npm test` (Vitest), zgodność liczb z backendem |
| Typy i budowanie frontu | `npm run typecheck`, `npm run build` |
| Logika i API backendu: punktacja, silnik, propozycje, ocena ryzyka, symulacja, estymacja, hasła, ustawienia, źródła danych, cały przepływ przez HTTP na tymczasowej bazie SQLite, w tym Moje plany (297 testów) | `pytest`, `ruff check`, `ruff format --check` |
| Zgodność kontraktu front ↔ backend | test czytający pliki TypeScript, sprawdzony „testem mutacyjnym” (celowe rozjazdy są wykrywane) |
| Przejście całej ścieżki, w tym formularza, zapisu, listy planów, podglądu, usuwania i kolejnego planu, na komputerze i przy 375 px, bez błędów w konsoli i bez poziomego przewijania | prawdziwa przeglądarka (Chrome sterowany przez Playwright) na atrapach |
| To samo na prawdziwym backendzie (FastAPI, SQLite) z oddzielnymi kontami: plany jednego konta są niewidoczne dla drugiego (404 przy podglądzie i usuwaniu), dane zostają po odświeżeniu i ponownym logowaniu | uruchomiony `uvicorn` z `--demo-seed` oraz front z `VITE_USE_MOCKS=false` |

| **Nie** sprawdzone | Co zrobić |
|---|---|
| `ingest --fetch` na żywych API (Alpha Vantage, NBP, FRED) | uruchomić najpierw dla jednego instrumentu i obejrzeć wynik w bazie |
| praca na PostgreSQL (testy i próby używały SQLite) | ustawić `DATABASE_URL`, uruchomić `pytest` i `--demo-seed`, zadbać o migracje (Alembic) |
| uruchomienie na Windows (Git Bash, PowerShell) i w innych przeglądarkach niż Chrome | instrukcje w README są pisane pod Windows, ale nie były na nim wykonywane |

Znane ograniczenia prototypu: czcionka jest systemowa (celowo **bez Google Fonts**: zewnętrzny serwer czcionek dostawałby adres IP
każdego odwiedzającego, a to dane osobowe w rozumieniu RODO; własny krój można dodać z pakietu `@fontsource`); model oceny ryzyka jest **zastępczy** (rozkład t-Studenta), nie uczenie maszynowe;
dane w trybie demo są wygenerowane (ekrany to mówią); inflacja i oprocentowanie lokat w `--fetch` mają jeszcze przykładowy przebieg (TODO w `ingest.py`);
brak ekranu ustawień konta (pobranie i usunięcie danych odbywa się dziś na wniosek, co opisuje polityka prywatności);
zapis do PDF działa przez drukowanie z przeglądarki; **strony prawne (regulamin, prywatność, cookies) to wersje robocze** wymagające przeglądu prawnika.

## 10. Pomysły na dalszy rozwój pracy

* wytrenować prawdziwy model ryzyka (cechy: zmienność, momentum, VIX, krzywa rentowności z FRED; etykieta: strata powyżej progu w horyzoncie) i podpiąć go w `risk_model.py`;
* pełne dane: inflacja z GUS (BDL) i stopy lokat z NBP; przeliczenie funduszy UCITS na złote;
* ekran ustawień konta (eksport i usunięcie danych), migracje Alembic, wdrożenie z HTTPS;
* porównanie zapisanych planów obok siebie, porównanie propozycji z własnym portfelem użytkownika, powiadomienia o potrzebie zbilansowania.
