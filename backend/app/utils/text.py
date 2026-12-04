"""Helpers for turning the flat TMDB text columns into structured metadata."""
import re

GENRES = ["Science Fiction", "TV Movie", "Action", "Adventure", "Animation", "Comedy", "Crime",
          "Documentary", "Drama", "Family", "Fantasy", "Foreign", "History", "Horror", "Music",
          "Mystery", "Romance", "Thriller", "War", "Western"]
SUFFIXES = {"jr.", "jr", "sr.", "sr", "ii", "iii", "iv"}


def parse_genres(text: str) -> list[str]:
    """'Action Science Fiction' -> ['Action', 'Science Fiction'] (multi-word genres first)."""
    found = []
    for g in GENRES:
        if re.search(rf"(?<!\w){re.escape(g)}(?!\w)", text or ""):
            found.append(g)
    return sorted(found, key=lambda g: (text or "").find(g))


def parse_cast(text: str) -> list[str]:
    """Legacy parsing helper; the live TMDB API returns cast and genre metadata as structured fields."""
    words = (text or "").split()
    names, i = [], 0
    while i < len(words):
        chunk = words[i:i + 2]
        i += 2
        while i < len(words) and words[i].lower() in SUFFIXES:
            chunk.append(words[i]); i += 1
        names.append(" ".join(chunk))
    return names


def token(s: str) -> str:
    """Collapse a name into a single TF-IDF token ('James Cameron' -> 'jamescameron')."""
    return re.sub(r"[^a-z0-9]", "", s.lower())
