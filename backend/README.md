# CineMatch AI Backend

The backend uses TMDB as its live movie catalogue; no local movie CSV is required.

```bash
cp .env.example .env  # Windows: Copy-Item .env.example .env
# Add your TMDB_API_KEY in .env
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Docs: `http://localhost:8000/docs`.

Run tests with `pytest` from this directory. TMDB credentials are required for live API usage but must never be committed.
