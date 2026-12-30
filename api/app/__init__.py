"""Horyzont, backend (FastAPI)

main.py - uruchomienie serwera i obsługa błędów
routers/ - endpointy HTTP
services/ - logika obliczeń (czyste funkcje, bez bazy i sieci)
db/ - tabele i połączenie z bazą (SQLAlchemy)
providers/ - pobieranie danych z zewnętrznych API (NBP, FRED, Alpha Vantage)
jobs/ - zadania uruchamiane z terminala lub crona
schemas.py - kształty żądań i odpowiedzi (kontrakt z frontendem)
"""
