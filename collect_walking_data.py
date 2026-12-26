"""Generate clearly labelled estimated walking-time rows from mapped distances.

These are synthetic estimates, NOT stopwatch measurements or real observations.
The estimate uses a constant average walking pace of 1.31 metres/second.
"""
from __future__ import annotations

import csv
from datetime import date
from itertools import permutations
from pathlib import Path

from RouteEngine import RouteEngine

PROJECT_DIR = Path(__file__).resolve().parent
DATA_FILE = PROJECT_DIR / "data" / "walking_times.csv"
WALKING_SPEED_MPS = 1.31
HOURS = range(8, 18)  # campus daytime scenarios, 08:00 through 17:00
FIELDNAMES = [
    "start", "destination", "distance_m", "hour", "walking_time_s",
    "source", "observed_date", "generated_date",
]


def main() -> None:
    print("=" * 64)
    print("NUML CAMPUS ESTIMATED WALKING-TIME DATA GENERATOR")
    print("=" * 64)
    print(f"Average walking pace: {WALKING_SPEED_MPS:.2f} metres/second")
    print("Times are estimates calculated from mapped OpenStreetMap distances.")
    print("IMPORTANT: These are synthetic estimates, NOT measured campus walks.")
    print("The hour values are scenarios; this formula does not model crowd or traffic.\n")

    print("Loading campus pedestrian network...")
    engine = RouteEngine()
    locations = sorted(engine.get_locations())
    if len(locations) < 2:
        raise RuntimeError("The route engine did not find at least two locations.")

    rows = []
    skipped = []
    pairs = list(permutations(locations, 2))
    print(f"Checking {len(pairs)} directed origin/destination pairs...")

    for start, destination in pairs:
        try:
            routes = engine.get_multiple_routes(start, destination, limit=1, hour=12)
            if not routes:
                skipped.append((start, destination, "No route returned"))
                continue
            distance = float(routes[0]["distance"])
            if distance <= 0:
                skipped.append((start, destination, "Invalid distance"))
                continue
            estimate = round(distance / WALKING_SPEED_MPS, 2)
            for hour in HOURS:
                rows.append({
                    "start": start,
                    "destination": destination,
                    "distance_m": round(distance, 1),
                    "hour": hour,
                    "walking_time_s": estimate,
                    "source": "estimated_average_pace_1.31mps",
                    "observed_date": "",
                    "generated_date": date.today().isoformat(),
                })
        except Exception as error:
            skipped.append((start, destination, str(error)))

    if not rows:
        raise RuntimeError("No connected campus routes were found; no dataset was written.")

    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    with DATA_FILE.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=FIELDNAMES)
        writer.writeheader()
        writer.writerows(rows)

    print("\nDATASET GENERATED")
    print(f"Routable directed pairs: {len(rows) // len(HOURS)}")
    print(f"Rows written: {len(rows)}")
    print(f"Hours represented: {HOURS.start}:00 to {HOURS.stop - 1}:00")
    print(f"Dataset: {DATA_FILE}")
    print(f"Unroutable pairs skipped: {len(skipped)}")
    print("\nExample rows:")
    for row in rows[:5]:
        print(
            f"{row['start']} -> {row['destination']} | "
            f"{row['distance_m']} m | {row['walking_time_s']} s | "
            f"{row['hour']}:00"
        )
    print("\nNEXT STEP")
    print("Run: python -m Modules.KNN_model")
    print("Remember: evaluation on these generated labels checks code behaviour only;")
    print("it does NOT measure real-world KNN prediction accuracy.")


if __name__ == "__main__":
    main()
