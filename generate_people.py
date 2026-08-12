"""
FameFace Challenge — people.json generator

Queries Wikidata for the top N most-famous people (by sitelink count,
i.e. number of Wikipedia language editions with an article about them)
within a set of broad, mainstream occupation categories, and writes a
static people.json with name, category, sitelinks, and a direct
Wikimedia Commons image URL.

No images are downloaded — only their public Commons URLs are stored.
Run this once (or whenever you want to regenerate/expand the library).

Usage:
    pip install requests
    python generate_people.py

Output:
    people.json
"""

import json
import time
import requests

WIKIDATA_SPARQL_ENDPOINT = "https://query.wikidata.org/sparql"
USER_AGENT = "FameFaceChallenge/1.0 (personal party game; contact: none)"

# Occupation -> category label used in-app for grouping (multiple-choice wrong options)
# Each entry is a Wikidata occupation/field QID mapped to our internal category name.
CATEGORY_FILTERS = {
    "music": ["Q639669", "Q36834"],       # musician, composer
    "film_tv": ["Q33999", "Q2526255"],    # actor, film director
    "sports": ["Q2066131"],               # athlete
    "science": ["Q901", "Q170790"],       # scientist, mathematician
    "politics_history": ["Q372436", "Q48352", "Q116"],  # statesperson, head of state, monarch
    "literature": ["Q36180"],             # writer
}

MIN_SITELINKS = 70   # only genuinely famous people match — keeps the query cheap
PER_CATEGORY_LIMIT = 150  # unsorted candidate pool per occupation; we rank in Python after
TOTAL_LIMIT = 200

SPARQL_TEMPLATE = """
SELECT ?person ?personLabel ?image ?sitelinks WHERE {{
  ?person wdt:P106 wd:{occupation_qid} .
  ?person wdt:P18 ?image .
  ?person wikibase:sitelinks ?sitelinks .
  FILTER(?sitelinks > {min_sitelinks})
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en". }}
}}
LIMIT {per_category_limit}
"""


def run_query(occupation_qid, max_retries=4):
    query = SPARQL_TEMPLATE.format(
        occupation_qid=occupation_qid,
        per_category_limit=PER_CATEGORY_LIMIT,
        min_sitelinks=MIN_SITELINKS,
    )
    last_error = None
    for attempt in range(1, max_retries + 1):
        try:
            resp = requests.get(
                WIKIDATA_SPARQL_ENDPOINT,
                params={"query": query, "format": "json"},
                headers={"User-Agent": USER_AGENT},
                timeout=120,
            )
            resp.raise_for_status()
            return resp.json()["results"]["bindings"]
        except requests.RequestException as e:
            last_error = e
            if attempt < max_retries:
                wait = 15 * attempt
                print(f"    Attempt {attempt} failed ({e}); retrying in {wait}s...")
                time.sleep(wait)
    raise last_error


def main():
    all_people = []
    seen_ids = set()

    for category, qids in CATEGORY_FILTERS.items():
        print(f"Querying category: {category} ...")
        for qid in qids:
            print(f"  Occupation {qid} ...")
            try:
                rows = run_query(qid)
            except requests.RequestException as e:
                print(f"    Failed after retries: {e}")
                continue

            for row in rows:
                wikidata_id = row["person"]["value"].split("/")[-1]
                if wikidata_id in seen_ids:
                    continue
                seen_ids.add(wikidata_id)
                all_people.append({
                    "id": wikidata_id,
                    "name": row["personLabel"]["value"],
                    "category": category,
                    "sitelinks": int(row["sitelinks"]["value"]),
                    "image_url": row["image"]["value"],
                })
            time.sleep(2)  # be polite to the public endpoint between requests

    # Base selection: top TOTAL_LIMIT globally by sitelinks.
    all_people.sort(key=lambda p: p["sitelinks"], reverse=True)
    top_people = all_people[:TOTAL_LIMIT]
    selected_ids = {p["id"] for p in top_people}

    # Top-up pass: some categories (e.g. sports) tend to have lower sitelinks
    # than others (heads of state, scientists) and can get crowded out of a
    # pure global ranking. Guarantee a minimum per category by adding extras
    # on top — this means the final count can exceed TOTAL_LIMIT, which is fine.
    MIN_PER_CATEGORY = TOTAL_LIMIT // len(CATEGORY_FILTERS)

    by_category_people = {}
    for p in all_people:
        by_category_people.setdefault(p["category"], []).append(p)

    for category, cat_people in by_category_people.items():
        cat_people_sorted = sorted(cat_people, key=lambda p: p["sitelinks"], reverse=True)
        current_count = sum(1 for p in top_people if p["category"] == category)
        if current_count < MIN_PER_CATEGORY:
            needed = MIN_PER_CATEGORY - current_count
            for p in cat_people_sorted:
                if needed == 0:
                    break
                if p["id"] not in selected_ids:
                    top_people.append(p)
                    selected_ids.add(p["id"])
                    needed -= 1

    with open("public/people.json", "w", encoding="utf-8") as f:
        json.dump(top_people, f, ensure_ascii=False, indent=2)

    print(f"\nWrote {len(top_people)} people to public/people.json")
    by_category = {}
    for p in top_people:
        by_category[p["category"]] = by_category.get(p["category"], 0) + 1
    print("Breakdown by category:", by_category)


if __name__ == "__main__":
    main()
