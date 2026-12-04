from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from app.services import tmdb
from app.services.tmdb import TMDBError, summary

router = APIRouter()


def _call(fn, *args, **kwargs):
    try:
        return fn(*args, **kwargs)
    except TMDBError as exc:
        status = 503 if not tmdb.configured() else 502
        if "not found" in str(exc).lower():
            status = 404
        raise HTTPException(status_code=status, detail=str(exc)) from exc


@router.get("/health")
def health():
    return {"status": "ok", "catalogue": "TMDB API", "movies": "live/paginated", "features": "on-demand TF-IDF", "tmdb_configured": tmdb.configured()}


@router.get("/genres")
def get_genres():
    return _call(tmdb.genres)


@router.get("/featured")
def featured():
    def load():
        data = tmdb.popular_movies(1)
        items = data.get("results", [])
        if not items:
            raise TMDBError("TMDB did not return a featured movie.")
        return summary(items[0])
    return _call(load)


@router.get("/search")
def search(q: str = Query("", max_length=100), limit: int = Query(8, ge=1, le=20)):
    return _call(tmdb.search_movies, q, 1, limit)


@router.get("/smart-search")
def smart_search(q: str = Query(..., min_length=2, max_length=250), limit: int = Query(24, ge=1, le=30)):
    return _call(tmdb.smart_search, q, limit)


@router.get("/movies")
def browse(q: Optional[str] = None, genre: Optional[str] = None, year_from: Optional[int] = None,
          year_to: Optional[int] = None, min_rating: float = Query(0, ge=0, le=10),
          sort: str = Query("popularity", pattern="^(popularity|rating|year|oldest)$"),
          page: int = Query(1, ge=1), page_size: int = Query(24, ge=1, le=60)):
    try:
        # TMDB's API returns up to 20 items per page; the UI's page size remains
        # compatible, while pagination follows TMDB's catalogue-wide page count.
        if q and q.strip():
            data = tmdb._get("/search/movie", {"query": q.strip(), "page": page, "include_adult": "false"})
        else:
            sort_by = {"popularity": "popularity.desc", "rating": "vote_average.desc", "year": "primary_release_date.desc", "oldest": "primary_release_date.asc"}[sort]
            params = {"page": page, "sort_by": sort_by, "vote_average.gte": min_rating, "include_adult": "false",
                      "primary_release_date.gte": f"{year_from}-01-01" if year_from else None,
                      "primary_release_date.lte": f"{year_to}-12-31" if year_to else None}
            if genre:
                gid = tmdb.genre_id(genre)
                if gid:
                    params["with_genres"] = gid
            params = {k: v for k, v in params.items() if v is not None}
            data = tmdb.discover_movies(params)
        raw_items = data.get("results", [])
        items = [summary(m) for m in raw_items]
        # TMDB search does not support all discover filters, so apply these to
        # search results too. They apply to the current page, with total updated.
        if genre:
            items = [m for m in items if genre.casefold() in [g.casefold() for g in m["genres"]]]
        if year_from:
            items = [m for m in items if m["year"] and m["year"] >= year_from]
        if year_to:
            items = [m for m in items if m["year"] and m["year"] <= year_to]
        if min_rating:
            items = [m for m in items if m["rating"] >= min_rating]
        total = int(data.get("total_results", len(items)))
        pages = int(data.get("total_pages", 1))
        return {"items": items, "total": total, "page": int(data.get("page", page)), "pages": pages}
    except TMDBError as exc:
        raise HTTPException(status_code=503 if not tmdb.configured() else 502, detail=str(exc)) from exc


@router.get("/movies/{movie_id}")
def movie(movie_id: int):
    return _call(tmdb.movie_details, movie_id)


@router.get("/movies/{movie_id}/media")
def media(movie_id: int):
    return _call(tmdb.get_media, movie_id)


@router.get("/movies/{movie_id}/watch-providers")
def watch_providers(movie_id: int, region: str = Query("IN", min_length=2, max_length=2)):
    return _call(tmdb.get_watch_providers, movie_id, region)


@router.get("/hidden-gems")
def hidden_gems(genre: Optional[str] = None, limit: int = Query(24, ge=1, le=30)):
    return _call(tmdb.hidden_gems, limit, genre)


@router.get("/surprise")
def surprise(genre: Optional[str] = None, min_rating: float = Query(6.0, ge=0, le=10)):
    return _call(tmdb.surprise_movie, genre, min_rating)
