# Horyzont: system wspomagania budowy osobistego portfela inwestycyjnego

Prototyp aplikacji z pracy inżynierskiej „Zintegrowany system wspomagania budowy osobistego portfela inwestycyjnego” (Uniwersytet WSB Merito Poznań, Informatyka). Aplikacja prowadzi użytkownika przez ścieżkę:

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

Aplikacja otwiera się pod adresem http://localhost:5173. Domyślnie działa na **danych przykładowych** (atrapach), więc nie potrzebuje serwera ani bazy i nie wymaga konfiguracji.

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
Baza SQLite to plik `api/horyzont.db`, który powstaje w folderze, z którego uruchomiono polecenia. Klucze do zewnętrznych API (Alpha Vantage, FRED) wpisuje się wyłącznie w `api/.env`, nigdy w kodzie frontu.

Endpointy planów: `GET /api/choices` (lista), `GET /api/choices/{id}` (jeden plan), `POST /api/choices` (zapis), `DELETE /api/choices/{id}` (usunięcie).

## Połączenie frontu z backendem

W folderze `web/` należy skopiować `.env.example` jako `.env` i ustawić:

```
VITE_USE_MOCKS=false
VITE_DEV_API_TARGET=http://localhost:8000
```

Potem trzeba zatrzymać `npm run dev` (Ctrl+C) i uruchomić ponownie, bo Vite czyta `.env` tylko przy starcie.
`VITE_API_BASE_URL` zostaje jako `/api`. Powrót do danych przykładowych: usunięcie linii `VITE_USE_MOCKS=false` i restart.
Front i backend muszą pochodzić z tej samej wersji repozytorium (`git pull` w obu miejscach).

## Backend na innym komputerze w sieci (wspólna praca lub pokaz)

Na komputerze-serwerze backend uruchamia się tak, żeby był widoczny w sieci:

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Python musi mieć zgodę w zaporze Windows (sieć prywatna), a adres komputera pokazuje `ipconfig` („Adres IPv4”, np. `192.168.0.23`).
Z innego komputera `http://192.168.0.23:8000/api/health` powinno zwrócić `{"status":"ok"}`. Wtedy w `web/.env` ustawia się
`VITE_USE_MOCKS=false` i `VITE_DEV_API_TARGET=http://192.168.0.23:8000`.

Wariant „na pokaz”: ten sam komputer uruchamia też front (`cd web`, `npm install`, `npm run dev -- --host`, w `web/.env` tylko `VITE_USE_MOCKS=false`),
a inne osoby w tej samej sieci otwierają `http://192.168.0.23:5173` w przeglądarce.

Dopóki działa tryb `dev` (publiczne hasło konta demo, otwarty `/docs`), port nie powinien być otwarty na routerze do internetu. Komputery w różnych
sieciach można połączyć prywatną siecią (np. Tailscale) albo tunelem. Na prawdziwym serwerze ustawia się `APP_ENV=prod`, `COOKIE_SECURE=true`,
`ALLOW_DEMO_DATA=false`, front buduje się z `VITE_USE_MOCKS=false` i podaje pod tym samym adresem co `/api` (HTTPS).

## Testy i kontrola kodu

```bash
cd web && npm run typecheck && npm test      # front
cd api && pytest && ruff check .             # backend
```

Test `api/tests/test_api.py` uruchamia się dopiero po `pip install -r requirements.txt` (bez FastAPI jest pomijany).

## Gdy coś nie działa

| Objaw | Co zrobić |
|---|---|
| `npm` / `node` „nie jest rozpoznawane” | zainstalować Node.js LTS, zamknąć i otworzyć VS Code ponownie, sprawdzić `node -v` |
| PowerShell: „wykonywanie skryptów jest wyłączone” | użyć terminala Git Bash albo Command Prompt, albo raz wpisać `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| port 5173 zajęty | Vite wybierze następny i wypisze adres w terminalu |
| biała strona | F12, zakładka Console, odczytać czerwone komunikaty |
| „Nie udało się połączyć z serwerem” | w `web/.env` jest `VITE_USE_MOCKS=false`, a backend nie działa: uruchomić backend albo usunąć tę linię |
| w terminalu nie ma `git` / `python` | zainstalować program i uruchomić VS Code ponownie |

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
