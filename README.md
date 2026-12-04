# CineMatch AI — Live Movie Discovery & AI Recommendations

CineMatch AI uses **The Movie Database (TMDB) API as its live movie catalogue**. The project no longer ships or reads a static movie CSV. Search, browsing, movie details, genres, posters, trailers, and streaming-provider information are requested from TMDB when needed. The recommendation endpoint builds TF-IDF vectors from the selected movie and a live candidate list returned by TMDB, then ranks those candidates with cosine similarity.

## Features

- Live movie search and paginated discovery
- Popular featured title and highest-rated / newest browsing
- Genre, rating, and release-year filters (including classic films and current releases represented in TMDB)
- Dynamic movie details, cast, director, posters, backdrops, and trailers
- Where to Watch provider information by region
- Content-based recommendations using TF-IDF + cosine similarity on live metadata
- Recommendation similarity scores, evidence-based explanations, and genre-diversity re-ranking
- Account-backed watchlist, watch history, and movie feedback, with browser-local guest data
- Email/password and Google sign-in, with profile settings and sign-out
- Natural-language smart search with supported genre, year, language, minimum-rating, and runtime filters
- First-open mood check-in MCQ with mood-based live recommendations
- Surprise Me: random discovery pick with optional genre constraint
- Hidden Gems: well-rated candidates with comparatively modest popularity
- Movie Comparison Assistant for release year, rating, runtime, language, genres, director, and cast
- Watchlist AI prioritization based on a user's natural-language preference
- Like / Not interested / Already watched feedback that re-ranks recommendation results locally
- Personalised home recommendations based on watched movie history
- In-memory backend response cache to reduce repeat API requests

## Requirements

- Python 3.10 or newer
- Node.js 18 or newer
- A TMDB API key or API Read Access Token
- Internet connection

## Setup

### 1. Configure TMDB

Create a TMDB account and request API credentials from the [TMDB API settings](https://www.themoviedb.org/settings/api). Read the [TMDB authentication guide](https://developer.themoviedb.org/docs/authentication-application) if you need help choosing a key/token.

From the project root, create your backend environment file:

**Windows PowerShell**
```powershell
Copy-Item backend/.env.example backend/.env
notepad backend/.env
```

**macOS / Linux**
```bash
cp backend/.env.example backend/.env
nano backend/.env
```

Set `TMDB_API_KEY` to your TMDB API key or Read Access Token. The key stays on the backend; do not put it in a `VITE_` variable or commit `backend/.env`.

### Google sign-in

Google sign-in is optional and requires a Google OAuth **Web application** client ID:

1. In Google Cloud Console, configure the OAuth consent screen and create a Web application OAuth client.
2. Add `http://127.0.0.1:5173` and `http://localhost:5173` as authorized JavaScript origins. Add your production app origin before deployment.
3. Copy the client ID into `GOOGLE_CLIENT_ID` in `backend/.env` and `VITE_GOOGLE_CLIENT_ID` in `frontend/.env`. Use the same ID in both places.
4. Restart the backend and Vite after changing either environment file.

The client ID is public configuration, not a secret. The backend verifies Google's signed ID token and stores the Google account identifier, verified email, and display name in the configured database; it does not store Google's ID token. A verified Google email matching an existing CineMatch email signs into that existing account.

### 2. Start the backend

```bash
cd backend
python -m venv venv
```

Activate it:

```powershell
# Windows PowerShell
.\venv\Scripts\Activate.ps1
```

```bash
# macOS / Linux
source venv/bin/activate
```

Install and start:

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Backend health and interactive API documentation:
- `http://localhost:8000/health`
- `http://localhost:8000/docs`

### 3. Start the frontend

On Windows, after installing the backend dependencies, you can start both services with one command from the project root. Double-click `start-dev.cmd` or run it in PowerShell:

```powershell
.\start-dev.cmd
```

The launcher starts Uvicorn from the `backend` directory, reuses it when it is already healthy, waits for `/health`, and then starts Vite on `http://127.0.0.1:5173`. It also uses `127.0.0.1` consistently to avoid local IPv4/IPv6 hostname mismatches.

For separate terminals, use the commands below.

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

Copy `frontend/.env.example` to `frontend/.env` to configure the Google client ID. If the backend runs at another address, also set `VITE_API_URL` to that backend URL. Restart Vite after changing environment variables.

### Account storage and deployment

The backend uses SQLite locally by default, creating `backend/data/cinematch.sqlite3`. `CINEMATCH_DB_PATH` can select another SQLite file. If `DATABASE_URL` is set to a PostgreSQL connection URL, the backend uses PostgreSQL and initializes its account tables automatically. Existing SQLite data is not copied to PostgreSQL automatically.

Session cookies are HttpOnly and last for 30 days. For HTTPS deployments, set `CINEMATCH_COOKIE_SECURE=true`. Configure `CORS_ORIGINS` as a comma-separated list of exact frontend origins; do not use `*` with credentialed requests.

#### Render setup

1. Create a Render PostgreSQL database and copy its internal connection URL into the backend service's `DATABASE_URL`.
2. Create a Python web service with root directory `backend`, build command `pip install -r requirements.txt`, and start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
3. Set backend variables: `TMDB_API_KEY`, `GOOGLE_CLIENT_ID`, `CORS_ORIGINS` (the exact deployed frontend origin), `CINEMATCH_COOKIE_SECURE=true`, and `CINEMATCH_COOKIE_SAMESITE=none` when the frontend and API are on separate sites.
4. Create a static site with root directory `frontend`, build command `npm ci && npm run build`, and publish directory `dist`. Add the SPA rewrite `/*` to `/index.html`.
5. Set frontend build variables `VITE_API_URL` to the backend's public URL and `VITE_GOOGLE_CLIENT_ID` to the same Google client ID used by the backend.
6. Add the deployed frontend origin to the Google OAuth client's authorized JavaScript origins.

Choose a PostgreSQL plan that meets your retention needs. The Render database is a separate resource; verify its current pricing before creating it.

## Personalization features

- **Watch history:** On a movie detail page, users can answer “Yes, watched” or “Not yet”. Signed-in users' watchlist, viewing history, watched answers, and movie feedback sync to their account in the configured database; guest data stays in browser `localStorage`. The home page combines recommendations generated from the user's latest watched titles and excludes titles already marked watched.
- **Natural-language search and filters:** The Smart Search page recognises common genre synonyms such as “funny” → Comedy and “scary” → Horror. It also parses supported constraints such as “Tamil thrillers after 2020 under two hours” into TMDB language, release-date, genre, and runtime filters. This is deterministic rule-based intent extraction, not a large language model.
- **Why this movie?:** Recommendation explanations use overlapping genres, available shared director metadata, and shared metadata terms. Explanations describe observable matches rather than claiming a predicted probability of enjoyment.
- **Surprise Me and Hidden Gems:** Both pages query TMDB live. Hidden Gems combines rating/vote thresholds with relative popularity; it is a discovery heuristic, not a formal award or quality certification.
- **Comparison:** Select two titles to compare available metadata side by side. The higher-rated title is highlighted as a TMDB rating comparison, not a personal preference prediction.
- **Feedback and watchlist prioritization:** Like / Not interested / Already watched feedback is stored with the signed-in account (or locally for guests) and adjusts client-side ranking of recommendation results. The watchlist prompt ranks saved titles using their known genres, titles, and plot summaries; it is a lightweight local matcher, not an LLM.
- **Mood check-in:** On the first app open per browser tab session, a multiple-choice mood dialog appears. The selected mood is stored locally and the home page shows recommendations matching that mood. Use the sparkle button in the navigation to retake the quiz.
- **Privacy note:** Signed-in movie data is scoped to the user's account and stored by the backend; guests' movie data and mood preferences remain browser-local. Clearing browser storage clears guest preferences, but does not delete signed-in data from the database.

## How the live catalogue works

1. The frontend calls the FastAPI backend.
2. FastAPI requests search/discover/detail data from TMDB.
3. The backend normalizes TMDB responses into the shape used by CineMatch's UI.
4. TMDB images are resized and converted to WebP through `images.weserv.nl`, which helps them load where TMDB's image host is slow or unreachable. Movie details include cast, crew, keywords, and trailers where available.
5. The recommendations endpoint gets a candidate list from TMDB's similar/recommended endpoints. CineMatch then vectorizes the selected movie and those candidates with TF-IDF and ranks them with cosine similarity.

The recommendation similarity score represents metadata similarity, **not** the probability that a viewer will like a movie.

## API routes

| Endpoint | Purpose |
|---|---|
| `GET /health` | Backend status and TMDB configuration status |
| `POST /auth/register` | Create an account and sign in |
| `POST /auth/login` | Sign in to an existing account |
| `POST /auth/google` | Verify a Google ID token and sign in or create an account |
| `POST /auth/logout` | Revoke the current session |
| `GET /auth/me` | Get the current signed-in user |
| `GET /auth/data`, `PUT /auth/data` | Load or save the signed-in user's movie data |
| `PATCH /auth/profile` | Update the account display name |
| `POST /auth/password` | Change the account password |
| `GET /search?q=inter` | Live movie search |
| `GET /smart-search?q=horror%20comedy` | Natural-language keyword and genre search |
| `GET /movies` | Paginated discovery, optional title query, genre, year, rating, and sort filters |
| `GET /movies/{id}` | Live movie details, credits, keywords, and trailer key |
| `GET /movies/{id}/media` | Poster, backdrop, and trailer metadata |
| `GET /movies/{id}/watch-providers?region=IN` | Streaming availability by region |
| `GET /recommendations/{id}?top_n=10` | TF-IDF/cosine ranking of live TMDB candidates |
| `GET /genres` | TMDB movie genre names |
| `GET /featured` | Current popular featured movie |
| `GET /hidden-gems?genre=Drama&limit=24` | Rated films with relatively modest popularity |
| `GET /surprise?genre=Comedy&min_rating=6` | Random live discovery pick |

## About “all movies, oldest to latest”

CineMatch no longer has the 4,803-title static CSV limitation. It can query TMDB's much broader, continuously updated catalogue and filter by release year from early cinema through the current year. Results are paginated and reflect the titles TMDB has indexed and makes available through its API; no third-party catalogue can guarantee every movie ever made. Some older, regional, independent, or unreleased titles may have incomplete metadata.

TMDB limits page sizes and API usage, so the app requests pages on demand rather than downloading the entire catalogue. Responses are cached in memory for 10 minutes per backend process.

## Troubleshooting

- **“TMDB API key is missing”**: make sure `backend/.env` exists and contains `TMDB_API_KEY=...`, then restart Uvicorn.
- **401 from TMDB**: verify the key/token is valid and copied without extra quotes/spaces.
- **No poster or trailer**: TMDB may not have an image/trailer for that title. The UI falls back to a generated poster.
- **No streaming providers**: provider availability varies by movie and country.
- **Rate limit / network errors**: wait and retry; repeat responses are cached temporarily.

## Attribution

This product uses the TMDB API but is not endorsed or certified by TMDB. Review the [TMDB terms of use](https://www.themoviedb.org/terms-of-use) and attribution requirements before public deployment.

The local JioHotstar and Amazon Prime Video provider icons are adapted from [Arcticons](https://icon-sets.iconify.design/arcticons/) by Donnnno, licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The YouTube provider icon is adapted from [Simple Icons](https://simpleicons.org/), released under CC0.
