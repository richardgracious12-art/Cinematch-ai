from fastapi import APIRouter, HTTPException, Query
from app.services.engine import recommendations as get_recommendations
from app.services.tmdb import TMDBError
from app.services import tmdb

router = APIRouter()


@router.get("/recommendations/{movie_id}")
def recommendations(movie_id: int, top_n: int = Query(10, ge=1, le=20)):
    try:
        return get_recommendations(movie_id, top_n)
    except TMDBError as exc:
        raise HTTPException(status_code=503 if not tmdb.configured() else 502, detail=str(exc)) from exc
