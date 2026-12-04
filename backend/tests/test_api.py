import pytest
from fastapi.testclient import TestClient
from app.main import _cors_origins, app
from app.services import tmdb

c = TestClient(app)


def test_cors_origins_can_be_configured_for_hosted_frontends(monkeypatch):
    monkeypatch.setenv(
        "CORS_ORIGINS",
        "https://cinematch.onrender.com, https://preview.example.com/",
    )

    assert _cors_origins() == [
        "https://cinematch.onrender.com",
        "https://preview.example.com",
    ]


def test_cors_origins_reject_wildcard_with_credentials(monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", "*")

    with pytest.raises(ValueError, match="explicit HTTP\\(S\\) origins"):
        _cors_origins()


def test_health_does_not_require_api_key():
    response = c.get("/health")
    assert response.status_code == 200
    assert response.json()["catalogue"] == "TMDB API"


def test_search_uses_live_catalogue(monkeypatch):
    monkeypatch.setattr(tmdb, "search_movies", lambda q, page=1, limit=8: [
        {"id": 157336, "title": "Interstellar", "year": 2014, "rating": 8.7, "votes": 1000,
         "popularity": 90, "genres": ["Adventure"], "overview": "Space exploration", "tagline": ""}
    ] if q == "inter" else [])
    response = c.get("/search", params={"q": "inter"})
    assert response.status_code == 200
    assert response.json()[0]["title"] == "Interstellar"


def test_browse_returns_paginated_catalogue(monkeypatch):
    monkeypatch.setattr(tmdb, "discover_movies", lambda params: {
        "page": 1, "total_pages": 12, "total_results": 231,
        "results": [{"id": 1, "title": "Classic Film", "release_date": "1920-01-01",
                     "vote_average": 7.1, "vote_count": 50, "popularity": 2,
                     "genre_ids": [], "overview": "A classic."}]
    })
    response = c.get("/movies", params={"year_from": 1900, "year_to": 1930})
    assert response.status_code == 200
    assert response.json()["total"] == 231
    assert response.json()["items"][0]["title"] == "Classic Film"


def test_missing_key_returns_helpful_error(monkeypatch):
    monkeypatch.setattr(tmdb, "configured", lambda: False)
    monkeypatch.setattr(tmdb, "search_movies", lambda *args, **kwargs: (_ for _ in ()).throw(tmdb.TMDBError("TMDB API key is missing.")))
    response = c.get("/search", params={"q": "test"})
    assert response.status_code == 503
    assert "TMDB API key is missing" in response.json()["detail"]


def test_media_returns_trailer_metadata(monkeypatch):
    monkeypatch.setattr(tmdb, "get_media", lambda movie_id: {
        "poster": "https://image.tmdb.org/t/p/w500/poster.jpg",
        "backdrop": "https://image.tmdb.org/t/p/w1280/backdrop.jpg",
        "trailer": "youtube-key",
        "configured": True,
    })
    response = c.get("/movies/550/media")
    assert response.status_code == 200
    assert response.json()["trailer"] == "youtube-key"


def test_smart_search_uses_natural_language(monkeypatch):
    monkeypatch.setattr(tmdb, "smart_search", lambda q, limit=24: {
        "query": q, "interpreted_genres": ["Horror", "Comedy"], "matched_terms": ["funny"],
        "total": 1, "items": [{"id": 99, "title": "A Funny Horror Film", "genres": ["Horror", "Comedy"]}]
    })
    response = c.get("/smart-search", params={"q": "I want a horror movie that is funny", "limit": 12})
    assert response.status_code == 200
    assert response.json()["interpreted_genres"] == ["Horror", "Comedy"]
    assert response.json()["items"][0]["title"] == "A Funny Horror Film"


def test_hidden_gems_endpoint(monkeypatch):
    monkeypatch.setattr(tmdb, "hidden_gems", lambda limit=24, genre=None: {"items": [{"id": 1, "title": "Quiet Gem"}], "total": 1, "genre": genre})
    response = c.get("/hidden-gems", params={"genre": "Drama", "limit": 10})
    assert response.status_code == 200
    assert response.json()["items"][0]["title"] == "Quiet Gem"
    assert response.json()["genre"] == "Drama"


def test_surprise_endpoint(monkeypatch):
    monkeypatch.setattr(tmdb, "surprise_movie", lambda genre=None, min_rating=6.0: {"id": 2, "title": "Surprise Film", "reason": "A surprise"})
    response = c.get("/surprise", params={"genre": "Comedy", "min_rating": 7})
    assert response.status_code == 200
    assert response.json()["title"] == "Surprise Film"


def test_smart_search_extracts_language_year_and_runtime(monkeypatch):
    captured = {}
    monkeypatch.setattr(tmdb, "genres", lambda: ["Thriller"])
    monkeypatch.setattr(tmdb, "genre_id", lambda name: 53 if name == "Thriller" else None)
    def fake_discover(params):
        captured.update(params)
        return {"page": 1, "total_pages": 1, "total_results": 1,
                "results": [{"id": 10, "title": "Tamil Thriller", "release_date": "2022-01-01",
                             "vote_average": 7.2, "vote_count": 100, "popularity": 5,
                             "genre_ids": [], "overview": "A suspenseful mystery."}]}
    monkeypatch.setattr(tmdb, "discover_movies", fake_discover)
    result = tmdb.smart_search("Tamil thriller released after 2020 under two hours", 10)
    assert captured["with_original_language"] == "ta"
    assert captured["primary_release_date.gte"] == "2021-01-01"
    assert captured["with_runtime.lte"] == 120
    assert result["filters"]["language"] == "Tamil"


def test_smart_search_deduplicates_overlapping_pages(monkeypatch):
    monkeypatch.setattr(tmdb, "genres", lambda: [])
    first_page = [
        {"id": 1, "title": "First", "vote_average": 7, "popularity": 3},
        {"id": 2, "title": "Second", "vote_average": 7, "popularity": 2},
    ]
    second_page = [
        {"id": 2, "title": "Second", "vote_average": 7, "popularity": 2},
        {"id": 3, "title": "Third", "vote_average": 7, "popularity": 1},
    ]
    monkeypatch.setattr(tmdb, "discover_movies", lambda params: {
        "total_pages": 2,
        "total_results": 3,
        "results": first_page if params["page"] == 1 else second_page,
    })

    result = tmdb.smart_search("comfort", limit=3)

    assert [movie["id"] for movie in result["items"]] == [1, 2, 3]
