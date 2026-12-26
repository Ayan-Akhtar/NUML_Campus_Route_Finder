# KNN walking-time dataset

`walking_times.csv` contains the training rows used by the campus KNN model.

## How to generate the current dataset

From the project root, run:

```powershell
python collect_walking_data.py
```

The script reads route distances from the project's mapped OpenStreetMap pedestrian network and estimates time using a constant average walking pace of **1.31 m/s**:

`walking_time_s = distance_m / 1.31`

It creates rows for routable directed campus location pairs at daytime hour scenarios (08:00–17:00). It does not ask you to walk or use a stopwatch.

## Important academic limitation

Every generated row is labelled `estimated_average_pace_1.31mps`. These are **synthetic estimates, not actual campus measurements**. Repeating the same distance-derived estimate for different hours does not create independent real observations, and the formula does not model changes in pace by time of day, crowding, stairs, weather, or individual walking speed.

KNN can be trained and the software pipeline and charts can be demonstrated with this file, but MAE/RMSE calculated against these labels are only a demonstration of model behaviour. They do not establish real-world prediction accuracy and must not be described as evaluation against measured data. If actual stopwatch measurements become available later, add them as rows with `source=stopwatch` and a genuine `observed_date`.

## Columns

| Column | Meaning |
|---|---|
| `start` | Campus starting building/gate |
| `destination` | Campus destination building/gate |
| `distance_m` | Mapped walking route distance in metres |
| `hour` | Hour scenario (08–17) |
| `walking_time_s` | Estimated walking time in seconds |
| `source` | Provenance of the label; generated rows use `estimated_average_pace_1.31mps` |
| `observed_date` | Blank for generated estimates; only set for a real observation |
| `generated_date` | Date the estimate rows were generated |

To run the KNN experiment and create the Matplotlib charts, use:

```powershell
python -m Modules.KNN_model
```
