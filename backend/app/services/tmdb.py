"""TMDB API client used as CineMatch AI's live movie catalogue.

No movie catalogue is bundled with the project. Results are fetched on demand and
cached briefly in memory to reduce API traffic. Set TMDB_API_KEY in backend/.env.
"""
from __future__ import annotations

import os
import time
import threading
from pathlib import Path
from typing import Any

import httpx
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / ".env")
BASE_URL = "https://api.themoviedb.org/3"
IMAGE_BASE = "https://image.tmdb.org/t/p"
_CACHE_TTL = 60 * 10
_cache: dict[str, tuple[float, Any]] = {}
_lock = threading.Lock()

class TMDBError(RuntimeError):
    """A readable error from TMDB or its configuration."""


def _key() -> str:
    return os.getenv("TMDB_API_KEY", "").strip()


def configured() -> bool:
    return bool(_key())


def _headers_params() -> tuple[dict[str, str], dict[str, str]]:
    key = _key()
    if not key:
        raise TMDBError("TMDB API key is missing. Add TMDB_API_KEY to backend/.env and restart the backend.")
    if key.startswith("eyJ"):
        return {"Authorization": f"Bearer {key}"}, {}
    return {}, {"api_key": key}


def _get(path: str, params: dict[str, Any] | None = None, cache: bool = True) -> dict[str, Any]:
    headers, auth = _headers_params()
    query = {**auth, **(params or {})}
    cache_key = path + "?" + "&".join(f"{k}={query[k]}" for k in sorted(query))
    now = time.time()
    if cache:
        with _lock:
            entry = _cache.get(cache_key)
            if entry and now - entry[0] < _CACHE_TTL:
                return entry[1]
    try:
        response = None
        for attempt in range(3):
            try:
                response = httpx.get(f"{BASE_URL}{path}", params=query, headers=headers, timeout=15.0, trust_env=False)
                break
            except httpx.TransportError:
                if attempt == 2:
                    raise
                time.sleep(0.35 * (attempt + 1))
        assert response is not None
        if response.status_code == 401:
            raise TMDBError("TMDB rejected the API key. Check TMDB_API_KEY in backend/.env.")
        if response.status_code == 429:
            raise TMDBError("TMDB rate limit reached. Please wait a moment and try again.")
        if response.status_code == 404:
            raise TMDBError("Movie or resource not found in TMDB.")
        response.raise_for_status()
        data = response.json()
    except TMDBError:
        raise
    except httpx.TimeoutException as exc:
        raise TMDBError("TMDB took too long to respond. Please try again.") from exc
    except httpx.HTTPStatusError as exc:
        raise TMDBError(f"TMDB request failed (HTTP {exc.response.status_code}).") from exc
    except (httpx.HTTPError, ValueError) as exc:
        raise TMDBError("Could not connect to TMDB. Check your internet connection and try again.") from exc
    if cache:
        with _lock:
            _cache[cache_key] = (now, data)
    return data


def _image(path: str | None, size: str = "w500") -> str | None:
    return f"{IMAGE_BASE}/{size}{path}" if path else None


def _year(date: str | None) -> int | None:
    try:
        return int(date[:4]) if date and len(date) >= 4 else None
    except (TypeError, ValueError):
        return None


def _genre_names(raw_genres: list[Any]) -> list[str]:
    if not raw_genres:
        return []
    if isinstance(raw_genres[0], dict):
        return [g.get("name", "") for g in raw_genres if g.get("name")]
    # Search/discover responses usually contain genre IDs, not names.
    try:
        data = _get("/genre/movie/list", {"language": "en-US"})
        mapping = {int(g["id"]): g["name"] for g in data.get("genres", [])}
        return [mapping[int(g)] for g in raw_genres if str(g).isdigit() and int(g) in mapping]
    except (TMDBError, ValueError, TypeError):
        return []


def summary(raw: dict[str, Any]) -> dict[str, Any]:
    genres = raw.get("genres") or raw.get("genre_ids") or []
    genre_names = _genre_names(genres)
    return {
        "id": int(raw.get("id") or 0),
        "title": raw.get("title") or raw.get("original_title") or "Untitled movie",
        "year": _year(raw.get("release_date")),
        "rating": round(float(raw.get("vote_average") or 0), 1),
        "votes": int(raw.get("vote_count") or 0),
        "popularity": round(float(raw.get("popularity") or 0), 1),
        "language": raw.get("original_language") or "",
        "genres": genre_names,
        "overview": raw.get("overview") or "",
        "tagline": raw.get("tagline") or "",
        "poster_path": raw.get("poster_path"),
        "poster_url": _image(raw.get("poster_path")),
        "backdrop_url": _image(raw.get("backdrop_path"), "w1280"),
    }


def search_movies(query: str, page: int = 1, limit: int = 8) -> list[dict[str, Any]]:
    if not query.strip():
        return []
    data = _get("/search/movie", {"query": query.strip(), "page": max(1, page), "include_adult": "false"})
    results = data.get("results", [])[:max(1, min(limit, 20))]
    return [summary(m) for m in results]


def discover_movies(params: dict[str, Any] | None = None) -> dict[str, Any]:
    data = _get("/discover/movie", {"include_adult": "false", "include_video": "false", **(params or {})})
    return data


def popular_movies(page: int = 1) -> dict[str, Any]:
    return _get("/movie/popular", {"page": max(1, page)})


def top_rated_movies(page: int = 1) -> dict[str, Any]:
    return _get("/movie/top_rated", {"page": max(1, page)})


def movie_details(movie_id: int) -> dict[str, Any]:
    raw = _get(f"/movie/{int(movie_id)}", {"append_to_response": "credits,keywords,videos"})
    out = summary(raw)
    credits = raw.get("credits") or {}
    crew = credits.get("crew") or []
    cast = credits.get("cast") or []
    keywords_block = raw.get("keywords") or {}
    keywords = keywords_block.get("keywords") or keywords_block.get("results") or []
    videos = (raw.get("videos") or {}).get("results") or []
    trailers = [v for v in videos if v.get("site") == "YouTube" and v.get("type") == "Trailer"]
    trailers.sort(key=lambda v: not v.get("official", False))
    out.update({
        "director": next((p.get("name") for p in crew if p.get("job") == "Director"), None),
        "cast": [p.get("name") for p in cast[:10] if p.get("name")],
        "runtime": raw.get("runtime"),
        "homepage": raw.get("homepage") or None,
        "release_date": raw.get("release_date") or None,
        "keywords": [k.get("name") for k in keywords if k.get("name")],
        "trailer_key": trailers[0].get("key") if trailers else None,
    })
    return out


def genres() -> list[str]:
    data = _get("/genre/movie/list", {"language": "en-US"})
    return [g["name"] for g in data.get("genres", []) if g.get("name")]


def genre_id(name: str) -> int | None:
    data = _get("/genre/movie/list", {"language": "en-US"})
    target = name.strip().casefold()
    return next((int(g["id"]) for g in data.get("genres", []) if g.get("name", "").casefold() == target), None)


def get_media(movie_id: int) -> dict[str, Any]:
    try:
        raw = _get(f"/movie/{int(movie_id)}")
        videos = _get(f"/movie/{int(movie_id)}/videos").get("results", [])
    except TMDBError as exc:
        return {"poster": None, "backdrop": None, "trailer": None, "configured": configured(), "error": str(exc)}
    trailers = [v for v in videos if v.get("site") == "YouTube" and v.get("type") == "Trailer"]
    trailers.sort(key=lambda v: not v.get("official", False))
    return {"poster": _image(raw.get("poster_path")), "backdrop": _image(raw.get("backdrop_path"), "w1280"),
            "trailer": trailers[0].get("key") if trailers else None, "configured": configured()}


def get_watch_providers(movie_id: int, region: str = "IN") -> dict[str, Any]:
    region = (region or "IN").upper()[:2]
    base = {"configured": configured(), "region": region, "link": None, "stream": [], "rent": [], "buy": [], "free": [], "ads": []}
    try:
        data = _get(f"/movie/{int(movie_id)}/watch/providers")
    except TMDBError as exc:
        return {**base, "error": str(exc)}
    regional = (data.get("results") or {}).get(region, {}) or {}
    return {**base, "link": regional.get("link"), "stream": regional.get("flatrate", []),
            "rent": regional.get("rent", []), "buy": regional.get("buy", []),
            "free": regional.get("free", []), "ads": regional.get("ads", [])}


def recommendations_candidates(movie_id: int) -> list[dict[str, Any]]:
    candidates: dict[int, dict[str, Any]] = {}
    for endpoint in (f"/movie/{int(movie_id)}/similar", f"/movie/{int(movie_id)}/recommendations"):
        try:
            data = _get(endpoint, {"page": 1})
        except TMDBError:
            continue
        for item in data.get("results", []):
            mid = int(item.get("id") or 0)
            if mid and mid != int(movie_id):
                candidates[mid] = item
    return [summary(m) for m in candidates.values()]


def smart_search(query: str, limit: int = 24) -> dict[str, Any]:
    """Parse common natural-language movie requests into TMDB discover filters.

    This is deterministic intent extraction, not an LLM. It handles genres,
    release years, rating, runtime, language, and ranks candidates by text hits.
    """
    import re
    raw_query = (query or "").strip()
    if not raw_query:
        return {"query": raw_query, "interpreted_genres": [], "filters": {}, "items": []}
    lowered = raw_query.casefold()
    genre_aliases = {
        "action": ["action", "action-packed", "fighting"], "adventure": ["adventure", "adventurous", "quest"],
        "animation": ["animation", "animated", "cartoon", "anime"], "comedy": ["comedy", "funny", "humorous", "hilarious", "laugh", "lighthearted"],
        "crime": ["crime", "criminal", "gangster", "heist"], "documentary": ["documentary", "real life", "true story"],
        "drama": ["drama", "emotional", "tearjerker", "serious"], "family": ["family", "kids", "children", "child-friendly"],
        "fantasy": ["fantasy", "magical", "magic", "mythical"], "history": ["history", "historical", "period piece"],
        "horror": ["horror", "scary", "terrifying", "haunted", "creepy", "frightening"], "music": ["music", "musical", "singing", "dance"],
        "mystery": ["mystery", "mysterious", "whodunit", "detective", "solve a crime"], "romance": ["romance", "romantic", "love story", "date night", "relationship"],
        "science fiction": ["science fiction", "sci-fi", "scifi", "space", "futuristic"], "thriller": ["thriller", "suspense", "suspenseful", "tense", "psychological"],
        "war": ["war", "military", "battle"], "western": ["western", "cowboy"],
    }
    detected = []
    for genre, aliases in genre_aliases.items():
        if any(re.search(r"(?<![a-z])" + re.escape(alias) + r"(?![a-z])", lowered) for alias in aliases):
            detected.append(genre)
    canonical = {g.casefold(): g for g in genres()}
    chosen = [canonical[g] for g in detected if g in canonical]
    genre_ids = [genre_id(g) for g in chosen]
    genre_ids = [g for g in genre_ids if g is not None]

    filters: dict[str, Any] = {}
    params: dict[str, Any] = {"page": 1, "sort_by": "popularity.desc", "include_adult": "false", "vote_count.gte": 0}
    if genre_ids:
        params["with_genres"] = ",".join(str(g) for g in genre_ids)
        filters["genres"] = chosen
    # Date constraints: "after 2020", "before 1990", "between 1990 and 2000", "from 2015 to 2020".
    year_range = re.search(r"(?:between|from)\s+(19\d{2}|20\d{2})\s+(?:and|to)\s+(19\d{2}|20\d{2})", lowered)
    after = re.search(r"(?:after|since|from)\s+(19\d{2}|20\d{2})", lowered)
    before = re.search(r"(?:before|until|prior to)\s+(19\d{2}|20\d{2})", lowered)
    if year_range:
        y1, y2 = sorted((int(year_range.group(1)), int(year_range.group(2))))
        params["primary_release_date.gte"], params["primary_release_date.lte"] = f"{y1}-01-01", f"{y2}-12-31"
        filters["years"] = f"{y1}–{y2}"
    else:
        if after:
            y = int(after.group(1)); params["primary_release_date.gte"] = f"{y + (1 if 'after' in lowered else 0)}-01-01"; filters["after_year"] = y
        if before:
            y = int(before.group(1)); params["primary_release_date.lte"] = f"{y - (1 if 'before' in lowered else 0)}-12-31"; filters["before_year"] = y
    rating = re.search(r"(?:rated|rating|score|at least|minimum|min(?:imum)?)\s*(?:of)?\s*(\d(?:\.\d)?)\s*(?:/\s*10|stars?)?", lowered)
    if rating:
        rv = float(rating.group(1))
        if 0 <= rv <= 10:
            params["vote_average.gte"] = rv; params["vote_count.gte"] = 20; filters["minimum_rating"] = rv
    runtime = re.search(r"(?:under|less than|below|shorter than)\s+(\d{1,3}|one|two|three|four)\s*(hours?|hrs?|minutes?|mins?|min)?", lowered)
    if runtime:
        amount = {"one": 1, "two": 2, "three": 3, "four": 4}.get(runtime.group(1), int(runtime.group(1)) if runtime.group(1).isdigit() else 0)
        unit = (runtime.group(2) or "minutes").casefold()
        mins = amount * 60 if unit.startswith(("hour", "hr")) else amount
        if 40 <= mins <= 300:
            params["with_runtime.lte"] = mins; filters["runtime_under_minutes"] = mins
    language_aliases = {"tamil": "ta", "hindi": "hi", "malayalam": "ml", "telugu": "te", "kannada": "kn", "english": "en", "korean": "ko", "japanese": "ja", "french": "fr", "spanish": "es", "chinese": "zh"}
    language = next(((name, code) for name, code in language_aliases.items() if re.search(r"(?<![a-z])" + name + r"(?![a-z])", lowered)), None)
    if language:
        params["with_original_language"] = language[1]; filters["language"] = language[0].title()

    stop = {"i", "want", "a", "an", "the", "movie", "movies", "film", "films", "that", "should", "be", "with", "and", "or", "for", "me", "some", "something", "like", "please", "give", "find", "recommend", "recommendations", "watch", "to", "of", "in", "on", "it", "is", "are", "but", "not", "too", "very", "kind", "type", "under", "less", "than", "after", "before", "since", "between", "from", "rated", "rating", "minimum"}
    genre_words = {a for aliases in genre_aliases.values() for a in aliases if " " not in a}
    terms = [t for t in re.findall(r"[a-z0-9]+", lowered) if len(t) > 2 and t not in stop and t not in genre_words and not t.isdigit()]
    data = discover_movies(params)
    raw_items = list(data.get("results", []))
    if len(raw_items) < limit and int(data.get("total_pages", 1)) > 1:
        params["page"] = 2
        raw_items.extend(discover_movies(params).get("results", []))
    unique_items = []
    seen_ids = set()
    for movie in raw_items:
        movie_id = movie.get("id")
        if movie_id is not None:
            if movie_id in seen_ids:
                continue
            seen_ids.add(movie_id)
        unique_items.append(movie)
    items = [summary(m) for m in unique_items]
    def score(movie: dict[str, Any]) -> tuple[float, float, float]:
        haystack = " ".join([movie.get("title", ""), movie.get("overview", ""), " ".join(movie.get("genres", []))]).casefold()
        hits = sum(1 for term in terms if term in haystack)
        return (hits / max(len(terms), 1), float(movie.get("rating") or 0), float(movie.get("popularity") or 0))
    items.sort(key=score, reverse=True)
    for item in items:
        item["reason"] = _search_reason(item, chosen, terms, filters)
    return {"query": raw_query, "interpreted_genres": chosen, "matched_terms": terms, "filters": filters,
            "total": int(data.get("total_results", len(items))), "items": items[:max(1, min(limit, 30))]}


def _search_reason(movie: dict[str, Any], genres_found: list[str], terms: list[str], filters: dict[str, Any]) -> str:
    reasons = []
    overlap = [g for g in movie.get("genres", []) if g in genres_found]
    if overlap: reasons.append("matches " + ", ".join(overlap))
    haystack = (movie.get("title", "") + " " + movie.get("overview", "")).casefold()
    hits = [term for term in terms if term in haystack][:3]
    if hits: reasons.append("mentions " + ", ".join(hits))
    if filters.get("language"): reasons.append(filters["language"] + " language")
    if filters.get("years"): reasons.append("released " + filters["years"])
    elif filters.get("after_year"): reasons.append("released after " + str(filters["after_year"]))
    elif filters.get("before_year"): reasons.append("released before " + str(filters["before_year"]))
    if filters.get("minimum_rating"): reasons.append("meets your rating threshold")
    if filters.get("runtime_under_minutes"): reasons.append("within your runtime limit")
    return "Recommended because it " + "; ".join(reasons) + "." if reasons else "Ranked from your request using available TMDB metadata and rating/popularity."


def hidden_gems(limit: int = 24, genre: str | None = None) -> dict[str, Any]:
    """Find well-rated, lower-popularity films with enough votes to be meaningful."""
    params: dict[str, Any] = {"page": 1, "sort_by": "vote_average.desc", "vote_count.gte": 50,
                              "vote_average.gte": 6.5, "include_adult": "false"}
    if genre:
        gid = genre_id(genre)
        if gid: params["with_genres"] = gid
    first = discover_movies(params)
    raw = list(first.get("results", []))
    if int(first.get("total_pages", 1)) > 1:
        params["page"] = min(2, int(first.get("total_pages", 1)))
        raw += discover_movies(params).get("results", [])
    items = [summary(m) for m in raw]
    items.sort(key=lambda m: (float(m.get("rating") or 0) * 1.8 - float(m.get("popularity") or 0) * 0.06 + min(int(m.get("votes") or 0), 500) * 0.002), reverse=True)
    for item in items:
        item["reason"] = "Hidden gem candidate: strong audience rating with comparatively modest popularity."
    return {"items": items[:max(1, min(limit, 30))], "total": int(first.get("total_results", len(items))), "genre": genre}


def surprise_movie(genre: str | None = None, min_rating: float = 6.0) -> dict[str, Any]:
    """Return one varied pick from a randomly chosen page of discover results."""
    import random
    params: dict[str, Any] = {"page": 1, "sort_by": "popularity.desc", "vote_average.gte": min_rating,
                              "vote_count.gte": 25, "include_adult": "false"}
    if genre:
        gid = genre_id(genre)
        if gid: params["with_genres"] = gid
    first_page = discover_movies(params)
    total_pages = max(1, int(first_page.get("total_pages", 1)))
    selected_page = random.randint(1, min(8, total_pages))
    data = first_page if selected_page == 1 else discover_movies({**params, "page": selected_page})
    candidates = [summary(m) for m in data.get("results", [])]
    if not candidates and selected_page != 1:
        candidates = [summary(m) for m in first_page.get("results", [])]
    if not candidates:
        raise TMDBError("TMDB did not return a surprise movie. Try again.")
    picked = random.choice(candidates)
    picked["reason"] = "Your surprise pick: selected from a live TMDB discovery pool."
    return picked
