"""KNN walking-time prediction for the NUML Smart Campus Route Finder.

The bundled dataset may contain clearly labelled average-pace estimates.
Metrics on estimated labels are software demonstrations, not real-world
predictive-accuracy measurements.
"""
from __future__ import annotations

from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error, mean_squared_error
from sklearn.model_selection import KFold, cross_val_score, train_test_split
from sklearn.neighbors import KNeighborsRegressor
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

PROJECT_DIR = Path(__file__).resolve().parents[1]
DATA_FILE = PROJECT_DIR / "data" / "walking_times.csv"
RESULTS_DIR = PROJECT_DIR / "results" / "knn"
REQUIRED_COLUMNS = [
    "start", "destination", "distance_m", "hour", "walking_time_s"
]
MIN_TRAINING_ROWS = 20
ASSIGNMENT_TARGET_ROWS = 300
K_VALUES = (3, 5, 7, 9)


class DistanceTimeFallback:
    """Transparent temporary speed estimate used before KNN can be trained.

    This is NOT a trained KNN model; it keeps route calculation usable when
    no suitable dataset is available.
    """
    def predict(self, values):
        values = np.asarray(values, dtype=float)
        distances = values[:, 0]
        return np.maximum(1.0, distances / 1.3)


def load_walking_data(path: str | Path = DATA_FILE) -> pd.DataFrame:
    """Load and clean walking-time rows with Pandas, retaining provenance."""
    path = Path(path)
    if not path.exists():
        raise FileNotFoundError(
            f"Walking-time dataset not found: {path}\n"
            "Generate estimated rows with python collect_walking_data.py. "
            "See data/README.md for the data source and limitations."
        )

    data = pd.read_csv(path)
    missing = [column for column in REQUIRED_COLUMNS if column not in data.columns]
    if missing:
        raise ValueError("Dataset is missing columns: " + ", ".join(missing))

    data = data.copy()
    for column in ("distance_m", "hour", "walking_time_s"):
        data[column] = pd.to_numeric(data[column], errors="coerce")

    data["start"] = data["start"].astype("string").str.strip()
    data["destination"] = data["destination"].astype("string").str.strip()
    data = data.dropna(subset=REQUIRED_COLUMNS)
    data = data[
        (data["start"] != "")
        & (data["destination"] != "")
        & (data["distance_m"] > 0)
        & (data["walking_time_s"] > 0)
        & data["hour"].between(0, 23)
        & (data["start"] != data["destination"])
    ]
    data = data.drop_duplicates().reset_index(drop=True)

    if data.empty:
        raise ValueError("No valid walking observations remain after cleaning.")
    return data


def _make_model(k: int):
    return make_pipeline(
        StandardScaler(),
        KNeighborsRegressor(n_neighbors=k, weights="distance")
    )


def train_knn(path: str | Path = DATA_FILE, *, quiet: bool = False):
    """Train KNN when at least 20 valid dataset rows are available.

    The data source is printed so estimated rows are not mistaken for
    stopwatch observations. The full 300-row target is checked separately.
    """
    try:
        data = load_walking_data(path)
    except (FileNotFoundError, ValueError, pd.errors.EmptyDataError) as error:
        if not quiet:
            print("\nKNN TRAINING NOT AVAILABLE:", error)
            print("Using a temporary 1.3 m/s walking-speed estimate instead.")
        return DistanceTimeFallback()

    if len(data) < MIN_TRAINING_ROWS:
        if not quiet:
            print(
                f"\nOnly {len(data)} valid observations found; at least "
                f"{MIN_TRAINING_ROWS} are needed to train KNN."
            )
            print("Using a temporary 1.3 m/s walking-speed estimate instead.")
        return DistanceTimeFallback()

    estimated_only = ("source" in data.columns and data["source"].astype(str).str.startswith("estimated_").all())
    if estimated_only and not quiet:
        print("WARNING: training data contains generated average-pace estimates, not real walks.")
    if len(data) < ASSIGNMENT_TARGET_ROWS and not quiet:
        print(
            f"KNN dataset: {len(data)} rows. The assignment target is "
            f"{ASSIGNMENT_TARGET_ROWS} rows; these estimates do not count as real observations."
        )

    X = data[["distance_m", "hour"]].to_numpy(dtype=float)
    y = data["walking_time_s"].to_numpy(dtype=float)
    k = min(5, max(1, len(data) - 1))
    model = _make_model(k)
    model.fit(X, y)
    if not quiet:
        print(f"KNN model trained on {len(data)} dataset rows (K={k}).")
    return model


def run_knn_experiment(path: str | Path = DATA_FILE) -> dict:
    """Evaluate K=3,5,7,9 and save the required Matplotlib charts."""
    data = load_walking_data(path)
    if len(data) < ASSIGNMENT_TARGET_ROWS:
        raise ValueError(
            f"The dataset currently has {len(data)} valid rows. "
            f"At least {ASSIGNMENT_TARGET_ROWS} rows are needed to run this evaluation. "
            "If they are generated estimates, report the results as a demonstration, "
            "not real-world predictive accuracy."
        )

    estimated_only = ("source" in data.columns and data["source"].astype(str).str.startswith("estimated_").all())
    X = data[["distance_m", "hour"]].to_numpy(dtype=float)
    y = data["walking_time_s"].to_numpy(dtype=float)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42
    )

    # Select K using cross-validation on the training set only.
    folds = KFold(n_splits=5, shuffle=True, random_state=42)
    cv_results = []
    for k in K_VALUES:
        candidate = _make_model(k)
        scores = cross_val_score(
            candidate, X_train, y_train,
            cv=folds, scoring="neg_mean_absolute_error"
        )
        cv_results.append({"k": k, "cv_mae": float(-scores.mean())})

    best_k = min(cv_results, key=lambda item: item["cv_mae"])["k"]
    test_model = _make_model(best_k)
    test_model.fit(X_train, y_train)
    predictions = test_model.predict(X_test)
    mae = float(mean_absolute_error(y_test, predictions))
    rmse = float(np.sqrt(mean_squared_error(y_test, predictions)))

    # Final model used by the application is trained on all available rows.
    final_model = _make_model(best_k)
    final_model.fit(X, y)

    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    # Chart 1: walking-time distribution.
    plt.figure(figsize=(8, 5))
    plt.hist(data["walking_time_s"], bins=20, edgecolor="black")
    plt.title("Distribution of Estimated Campus Walking Times" if estimated_only else "Distribution of Observed Campus Walking Times")
    plt.xlabel("Walking time (seconds)")
    plt.ylabel("Number of observations")
    plt.tight_layout()
    plt.savefig(RESULTS_DIR / "01_walking_time_distribution.png", dpi=150)
    plt.close()

    # Chart 2: distance compared with actual walking time.
    plt.figure(figsize=(8, 5))
    plt.scatter(data["distance_m"], data["walking_time_s"], alpha=0.65)
    plt.title("Campus Route Distance vs Estimated Walking Time" if estimated_only else "Campus Route Distance vs Observed Walking Time")
    plt.xlabel("Route distance (metres)")
    plt.ylabel("Walking time (seconds)")
    plt.tight_layout()
    plt.savefig(RESULTS_DIR / "02_distance_vs_time.png", dpi=150)
    plt.close()

    # Chart 3: compare the K values using training-only cross-validation MAE.
    plt.figure(figsize=(8, 5))
    plt.bar(
        [str(item["k"]) for item in cv_results],
        [item["cv_mae"] for item in cv_results]
    )
    plt.title("KNN Comparison: 5-Fold Training Cross-Validation")
    plt.xlabel("Number of neighbours (K)")
    plt.ylabel("Mean absolute error (seconds)")
    plt.tight_layout()
    plt.savefig(RESULTS_DIR / "03_knn_k_comparison.png", dpi=150)
    plt.close()

    # Additional chart: distribution of observations by hour.
    plt.figure(figsize=(8, 5))
    data.groupby("hour").size().plot(kind="bar")
    plt.title("Number of Walking Observations by Hour")
    plt.xlabel("Hour of day (24-hour format)")
    plt.ylabel("Number of observations")
    plt.tight_layout()
    plt.savefig(RESULTS_DIR / "04_observations_by_hour.png", dpi=150)
    plt.close()

    results = {
        "rows": int(len(data)),
        "best_k": int(best_k),
        "mae_seconds": mae,
        "rmse_seconds": rmse,
        "cross_validation": cv_results,
        "charts_directory": str(RESULTS_DIR),
    }
    pd.DataFrame(cv_results).to_csv(RESULTS_DIR / "k_comparison.csv", index=False)
    with (RESULTS_DIR / "evaluation.txt").open("w", encoding="utf-8") as file:
        file.write(f"Valid dataset rows: {len(data)}\n")
        file.write("Data type: generated average-pace estimates (not real measurements)\n" if estimated_only else "Data type: supplied observations\n")
        if estimated_only:
            file.write("WARNING: metrics are a software demonstration only; they do not establish real-world prediction accuracy.\n")
        file.write(f"Selected K: {best_k}\n")
        file.write(f"Held-out test MAE: {mae:.2f} seconds\n")
        file.write(f"Held-out test RMSE: {rmse:.2f} seconds\n")
        file.write("\nCross-validation results (training set only):\n")
        for item in cv_results:
            file.write(f"K={item['k']}: MAE={item['cv_mae']:.2f} seconds\n")

    print("\nKNN MODEL EVALUATION")
    print("-" * 48)
    print(f"Dataset rows: {len(data)}")
    if estimated_only:
        print("DATA WARNING: labels are generated estimates, not stopwatch measurements.")
        print("MAE/RMSE here only check model behaviour; they are not real-world accuracy.")
    for item in cv_results:
        print(f"K={item['k']} | 5-fold CV MAE={item['cv_mae']:.2f} seconds")
    print(f"Selected K: {best_k}")
    print(f"Test MAE:  {mae:.2f} seconds")
    print(f"Test RMSE: {rmse:.2f} seconds")
    print(f"Charts and report saved in: {RESULTS_DIR}")
    return {"model": final_model, **results}


if __name__ == "__main__":
    run_knn_experiment()
