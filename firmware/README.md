# ESP32 Firmware Reference (Read-Only)

This folder documents the **existing, already-deployed ESP32 hardware** connected to the smart campus network.

> **Important:** Per project requirements, the existing ESP32 firmware is **not modified** by this application.

## Active Hardware Components

| Component | Purpose | API Field(s) |
| --- | --- | --- |
| ESP32 Microcontroller | Wi-Fi HTTP server on OPPO mobile hotspot | — |
| 2× IR Sensors | Student entry & exit counting | `students`, `classroom` |
| DHT11 Sensor | Ambient temperature (°C) & relative humidity (%) | `temperature`, `humidity` |
| HC-SR04 Ultrasonic Sensor | Water storage tank level measurement | `waterLevel`, `waterStatus` |
| Automatic LED Lighting | Occupancy-driven classroom light relay/LED | `light` |

## Unavailable Hardware (Not Yet Installed)

- **INA219** voltage/current/power sensor (energy monitoring) — displayed as `Sensor Not Connected`.
- **Air quality sensor** (e.g., MQ-135 / BME680) — displayed as `Sensor Not Connected`.

## Active Endpoint Contract

- **Current IP:** `10.30.92.159` (configurable via `ESP32_IP` or Dashboard Settings)
- **URL:** `http://10.30.92.159/data`
- **Method:** `GET`
- **Example Response:**

```json
{
  "students": 0,
  "classroom": "EMPTY",
  "temperature": 30.2,
  "humidity": 55.0,
  "light": "OFF",
  "waterLevel": 96.6,
  "waterStatus": "FULL"
}
```

If you later export your Arduino/PlatformIO `.ino` sketch for archival, place it in this directory without breaking the `/data` JSON contract.
