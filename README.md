# Dashboard KMTek — IoT Device Mapping & Management System

Web application for managing, monitoring, and geographically visualizing IoT devices on an interactive map (`Simplifying IoT Implementation`), built from the specification in `desain.md`.

## Features

- **Overview Dashboard**: Fleet KPI cards (`Total`, `Online`, `Warning`, `Offline`, `Unknown`), live map preview, category breakdown chart, and recent activity feed.
- **Interactive Device Map**: Map-centric workspace powered by Leaflet, OpenStreetMap/Vector/Satellite layers, marker clustering, status-colored markers, device & location search, filters, desktop collapsible list, and mobile bottom sheet.
- **Device Management**: Full CRUD with unique `Device ID` validation, interactive map **Coordinate Picker**, multi-topic MQTT configuration, pagination, search/filter/sort, and soft archiving that preserves historical telemetry.
- **Device Details**: General metadata, geographic map preview, MQTT configuration, latest JSON payload, telemetry trend chart, and historical log.
- **MQTT Connections & Simulator**: Broker management (passwords encrypted at rest and never exposed to frontend), live `MQTT.js` over WebSocket (`WS`/`WSS`) client, payload ingestion simulator, and unrecognized message debugging log.
- **Settings & RBAC**: Configurable offline timeout, map defaults, device category CRUD, light/dark mode, and role-based access control (`Administrator`, `Operator`, `Viewer`).

## Running Locally (Windows)

Double-click `start.bat` or run:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\server.ps1 -Port 8080
```

Then open `http://localhost:8080/` in your browser.

### Demo Accounts
- **Administrator**: `admin` / `admin123`
- **Operator**: `operator` / `operator123`
- **Viewer**: `viewer` / `viewer123`
