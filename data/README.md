# data/

| Folder | What |
|---|---|
| `calibration/` | Per-unit calibration results (`moisture-<unit>.json`, `load-<unit>.json`, `pump-<unit>.json`) with photos, produced on the bench (docs/03-SYSTEM/HARDWARE.md §5) |
| `recorded/` | Real batches exported from the unit for replay. Empty until the hardware batch runs |
| `fco/`, `market/`, `models/` | Reference data lives in `apps/web/src/content/data/` (FCO limits, price band, CO₂e factors, societies, buyers). Each file carries a `verified` flag and its source |
