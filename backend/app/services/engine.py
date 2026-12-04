"""On-demand content-based recommendations using TMDB metadata (no bundled CSV)."""
from __future__ import annotations

import re
from typing import Any

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.services import tmdb
from app.services.tmdb import TMDBError


def _text(movie: dict[str, Any]) -> str:
    parts = [movie.get("title", ""), " ".join(movie.get("genres") or []), movie.get("overview", ""),
             movie.get("tagline", ""), movie.get("director") or "", " ".join(movie.get("cast") or []),
             " ".join(movie.get("keywords") or [])]
    return " ".join(str(x) for x in parts if x)


def _reason(source: dict[str, Any], candidate: dict[str, Any]) -> str:
    shared = [g for g in candidate.get("genres", []) if g in source.get("genres", [])]
    source_words = set(re.findall(r"[a-z]{4,}", _text(source).casefold()))
    candidate_words = set(re.findall(r"[a-z]{4,}", _text(candidate).casefold()))
    common = sorted(source_words & candidate_words, key=lambda word: (-len(word), word))[:3]
    reasons = []
    if shared:
        reasons.append("shares genres: " + ", ".join(shared[:3]))
    if source.get("director") and source.get("director") == candidate.get("director"):
        reasons.append("shares director " + source["director"])
    if common:
        reasons.append("has related metadata terms: " + ", ".join(common))
    if not reasons:
        reasons.append("has the closest overall metadata vector in the candidate set")
    return "Recommended because it " + "; ".join(reasons) + "."


def _diversify(ranked: list[tuple[dict[str, Any], float]], top_n: int) -> list[tuple[dict[str, Any], float]]:
    """Greedy genre-aware re-ranking: retain relevance while penalizing repetition."""
    remaining = list(ranked)
    chosen: list[tuple[dict[str, Any], float]] = []
    genre_counts: dict[str, int] = {}
    while remaining and len(chosen) < top_n:
        best_i, best_adjusted = 0, float("-inf")
        for i, (movie, score) in enumerate(remaining):
            genres = movie.get("genres") or []
            repetition = sum(genre_counts.get(g, 0) for g in genres)
            adjusted = float(score) - repetition * 0.035
            if adjusted > best_adjusted:
                best_i, best_adjusted = i, adjusted
        movie, score = remaining.pop(best_i)
        chosen.append((movie, score))
        for genre in movie.get("genres") or []:
            genre_counts[genre] = genre_counts.get(genre, 0) + 1
    return chosen


def recommendations(movie_id: int, top_n: int = 10) -> dict[str, Any]:
    source = tmdb.movie_details(movie_id)
    candidates = tmdb.recommendations_candidates(movie_id)
    if not candidates:
        # Fall back to a broad discovery query using the source movie's genres.
        genre = (source.get("genres") or [None])[0]
        params: dict[str, Any] = {"sort_by": "popularity.desc", "page": 1}
        if genre:
            gid = tmdb.genre_id(genre)
            if gid:
                params["with_genres"] = gid
        data = tmdb.discover_movies(params)
        candidates = [tmdb.summary(m) for m in data.get("results", []) if int(m.get("id") or 0) != int(movie_id)]
    if not candidates:
        return {"movie": source, "method": "TF-IDF + cosine similarity over live TMDB metadata", "recommendations": []}

    # Candidate endpoints don't include cast/keywords. Enrich a small, bounded set
    # with details only where needed, to keep API usage reasonable.
    pool = candidates[:40]
    texts = [_text(source)] + [_text(m) for m in pool]
    try:
        matrix = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), sublinear_tf=True).fit_transform(texts)
        scores = cosine_similarity(matrix[0:1], matrix[1:]).ravel()
    except ValueError:
        scores = [0.0] * len(pool)
    ranked = sorted(zip(pool, scores), key=lambda item: float(item[1]), reverse=True)
    ranked = _diversify(ranked, top_n)
    output = []
    for movie, score in ranked:
        movie["similarity"] = round(float(score) * 100, 1)
        movie["shared"] = {"genres": [g for g in movie.get("genres", []) if g in source.get("genres", [])],
                            "keywords": [], "cast": [], "director": movie.get("director") if movie.get("director") == source.get("director") else None}
        movie["reason"] = _reason(source, movie)
        output.append(movie)
    return {"movie": source, "method": "TF-IDF + cosine similarity over live TMDB metadata", "recommendations": output}
