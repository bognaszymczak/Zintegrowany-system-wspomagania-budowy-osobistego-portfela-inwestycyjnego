"""Źródła danych rynkowych, każdy plik to jedno zewnętrzne API w dwóch warstwach:
- parse_*: czysta funkcja zamieniająca odpowiedź API na listę obserwacji (testowana na przykładowych odpowiedziach)
- fetch_*: cienkie wywołanie HTTP (httpx) plus parse_*
Wywołuje je tylko zadanie app/jobs/ingest.py, endpointy użytkownika czytają dane z bazy.
"""
