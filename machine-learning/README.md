# Machine Learning Modules (Planned — Later Phase)

These predictive analytics modules are **pending** until historical MySQL sensor data (and INA219 energy hardware for energy forecasting) is available.

## Planned Capabilities

| Module | File | Required Input | Status |
| --- | --- | --- | --- |
| Occupancy Prediction | `occupancy_prediction.py` | Historical `students` & timestamps from MySQL | Pending Data |
| Energy Consumption Forecasting | `energy_forecasting.py` | INA219 sensor data + lighting logs | Pending Hardware & Data |
| Water Refill Prediction | `water_refill_prediction.py` | Historical `waterLevel` depletion series | Pending Data |
| Anomaly Detection | `anomaly_detection.py` | Multi-metric historical telemetry | Pending Data |

No synthetic training results or fake predictions are generated in the live dashboard.
