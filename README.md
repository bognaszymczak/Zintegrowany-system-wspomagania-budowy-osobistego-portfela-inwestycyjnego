# Horyzont: system wspomagania budowy osobistego portfela inwestycyjnego

Prototyp aplikacji z pracy inżynierskiej „Zintegrowany system wspomagania budowy osobistego portfela inwestycyjnego”. Aplikacja prowadzi użytkownika przez ścieżkę:

**strona startowa → konto → formularz wstępny (5 kroków) → profil → 3 propozycje portfeli → szczegóły → suwaki → ocena ryzyka → zapis wyboru → Moje plany**

Zapisane wybory trafiają do zakładki „Moje plany”: można je przeglądać, usuwać i dodawać kolejne.

> To narzędzie edukacyjne. Pokazuje przykładowe portfele i symulacje, **nie jest doradztwem inwestycyjnym**.
> Wyniki z przeszłości nie gwarantują wyników w przyszłości. Konto mogą założyć tylko osoby pełnoletnie.

## Co jest w repozytorium

```
web/        front: React 19 + TypeScript + Vite (działa samodzielnie, na danych przykładowych)
api/        backend: Python + FastAPI + SQLAlchemy (baza SQLite lub PostgreSQL)
docs/       szczegółowy opis projektu: formularz, architektura, miejsca podłączenia API i bazy
.vscode/    polecane rozszerzenia i ustawienia dla VS Code
```

## Wymagania

| Program | Do czego | Wersja |
|---|---|---|
| [Git](https://git-scm.com) | pobranie repozytorium | dowolna |
| [Node.js](https://nodejs.org) | front | 20 lub 22 (LTS) |
| [Python](https://www.python.org) | backend (opcjonalnie) | 3.11 lub nowszy |
| [VS Code](https://code.visualstudio.com) | edytor | polecany, po otwarciu folderu warto zainstalować „zalecane rozszerzenia” |

## Szybki start: tylko front (bez backendu i bazy)

```bash
git clone https://github.com/bognaszymczak/Zintegrowany-system-wspomagania-budowy-osobistego-portfela-inwestycyjnego.git horyzont
cd horyzont/web
npm install
npm run dev
```

Aplikacja otwiera się pod adresem http://localhost:5173. Domyślnie działa na **danych przykładowych** (atrapach).

* Konto demonstracyjne: `demo@horyzont.pl` / `demo-haslo-12345` (na ekranie logowania jest przycisk wpisujący te dane).
* W formularzu wstępnym jest link „Uzupełnij przykładowe odpowiedzi (demo)”, który wypełnia całą ankietę.
* W trybie danych przykładowych konta, profile i zapisane plany są trzymane w `localStorage` przeglądarki, więc po odświeżeniu strony nie znikają (zalogowanie trwa do zamknięcia karty).

| Polecenie (w `web/`) | Do czego |
|---|---|
| `npm run dev` | serwer developerski z odświeżaniem na żywo |
| `npm run typecheck` | sprawdzenie typów TypeScript |
| `npm test` | testy jednostkowe (Vitest) |
| `npm run build` | wersja produkcyjna w katalogu `dist/` |

## Moje plany

Po ocenie ryzyka przycisk „Zapisz ten wybór” dodaje portfel do planów użytkownika. Dalej:

* **Moje plany** (`/plany`, link w nagłówku): konto, liczba planów i karty zapisanych planów (cel, skład, poziom ryzyka, typowy wynik, szansa na cel).
* **Podgląd planu** (`/plany/:planId`): wybrany profil, portfel i zmiany udziałów krok po kroku, skład, limity oraz pełna ocena ryzyka tego planu.
* **Usuwanie**: z listy i z podglądu, po potwierdzeniu. Plan innego użytkownika nie jest widoczny ani dostępny po adresie.
* **Dodaj kolejny plan**: otwiera formularz z ostatnimi odpowiedziami, więc wystarczy zmienić to, co różni nowy plan (np. cel lub horyzont). Poprzednie plany zostają.

Liczby przy planach są liczone przy każdym otwarciu na bieżących założeniach rynkowych, tym samym silnikiem co ekrany propozycji i oceny.

## Backend (opcjonalnie)

Wszystkie polecenia z folderu `api/`:

```bash
cd api
python -m venv .venv
source .venv/Scripts/activate      # Git Bash na Windows | cmd: .venv\Scripts\activate | macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env               # cmd: copy .env.example .env
pytest                             # testy backendu
python -m app.jobs.ingest --demo-seed        # dane przykładowe i konto demo
uvicorn app.main:app --reload --port 8000
```

Sprawdzenie: http://localhost:8000/api/health zwraca `{"status":"ok"}`. Dokumentacja i próbnik endpointów: http://localhost:8000/docs (tylko przy `APP_ENV=dev`), gotowe zapytania są w `api/requests.http` (rozszerzenie REST Client).
Baza SQLite to plik `api/horyzont.db`

Endpointy planów: `GET /api/choices` (lista), `GET /api/choices/{id}` (jeden plan), `POST /api/choices` (zapis), `DELETE /api/choices/{id}` (usunięcie).

## Testy i kontrola kodu

```bash
cd web && npm run typecheck && npm test      # front
cd api && pytest && ruff check .             # backend
```

Test `api/tests/test_api.py` uruchamia się dopiero po `pip install -r requirements.txt` (bez FastAPI jest pomijany).

## Praca z repozytorium

* Przed pracą: `git pull`. Po pracy: `git add .`, `git commit -m "krótki opis"`, `git push`.
* Pliki `.env` zawierają klucze i nie trafiają do repozytorium (`.gitignore` je blokuje, wchodzą tylko pliki `.env.example`).
* Na wspólnej gałęzi `main` nie używa się `git push --force`.

## Ograniczenia prototypu

* Dane rynkowe w trybie demo są przykładowe (ekrany to oznaczają). Pobieranie prawdziwych danych (`python -m app.jobs.ingest --fetch`, klucze w `api/.env`) nie było jeszcze sprawdzane na żywych API, a serie inflacji i lokat są do dodania.
* Ocena ryzyka używa prostego modelu statystycznego (rozkład t-Studenta), a nie wytrenowanego modelu uczenia maszynowego. Miejsce na prawdziwy model: `RISK_MODEL_PATH`.
* Regulamin, Polityka prywatności i Polityka cookies to wersje robocze, które przed publikacją musi sprawdzić prawnik.
* Brak ekranu ustawień konta (samodzielne pobieranie i usuwanie danych), a zapis do PDF to drukowanie z przeglądarki.

Szczegółowy opis (punktacja profilu, architektura, tabela „gdzie podłączyć API i bazę”): [docs/OPIS-PROJEKTU.md](docs/OPIS-PROJEKTU.md).
