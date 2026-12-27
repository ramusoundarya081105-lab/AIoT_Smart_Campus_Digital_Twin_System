# Database Layer (Planned — Next Phase)

Permanent historical storage using **MySQL** is prepared for the next phase of the project.

Currently, the Express backend keeps recent live ESP32 readings in an **in-memory ring buffer** (`MAX_HISTORY_POINTS=180`, ~6 minutes at 2-second intervals). No permanent database writes occur yet.

## Planned Files

- `schema.sql` — Normalized tables for `classrooms`, `sensor_readings`, `alert_events`, and `ml_predictions`.

## Future Activation Steps

1. Install MySQL 8+ and run `database/schema.sql`.
2. Install `mysql2` in `backend/`.
3. Set `DB_ENABLED=true` and credentials inside `backend/.env`.
4. Implement connection pooling inside `backend/src/services/databaseService.js`.
