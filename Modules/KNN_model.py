import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsRegressor
from sklearn.metrics import mean_absolute_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

def train_knn():

    np.random.seed(42)

    distance = np.random.randint(10, 401, 1000)
    hour = np.random.randint(8, 18, 1000)
    crowd = np.random.randint(1, 5, 1000)

    peak_hours = np.isin(hour, [10, 11, 12, 13, 14, 15]).astype(int)

    noise = np.random.normal(0, 2, 1000)

    walking_time = (
        distance / 1.3
        + crowd * 2
        + peak_hours * 3
        + noise
    )

    walking_time = np.maximum(walking_time, 1)

    X = np.column_stack([distance, hour, crowd])
    y = walking_time

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42
    )

    k_values = [3, 5, 7, 9]
    results = []

    print("\nKNN MODEL PERFORMANCE")
    print("-" * 40)

    for k in k_values:

        model = make_pipeline(
            StandardScaler(),
            KNeighborsRegressor(n_neighbors=k)
        )

        model.fit(X_train, y_train)

        predictions = model.predict(X_test)

        mae = mean_absolute_error(y_test, predictions)

        results.append((k, mae))

        print(f"K = {k} | MAE = {mae:.2f} seconds")

    best_k, best_mae = min(results, key=lambda item: item[1])

    print("-" * 40)
    print(f"Best K Value: {best_k}")
    print(f"Best MAE: {best_mae:.2f} seconds")

    final_model = make_pipeline(
        StandardScaler(),
        KNeighborsRegressor(n_neighbors=best_k)
    )

    final_model.fit(X, y)

    return final_model
