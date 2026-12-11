#pragma once
// Pin map: docs/03-SYSTEM/HARDWARE.md §2. ADC1 pins only for analog (ADC2 stops working while Wi-Fi is on).
constexpr int PIN_ONEWIRE = 4, PIN_MOIST = 34, PIN_HX_DT = 16, PIN_HX_SCK = 17;
constexpr int PIN_LID = 27, PIN_FLOAT = 26, PIN_ESTOP = 25;
constexpr int PIN_MOTOR = 18, PIN_PUMP = 19, PIN_LED = 13, PIN_BUZZER = 23;
constexpr unsigned long READ_INTERVAL_MS = 60000;
constexpr float PUMP_ML_PER_S = 8.0f;       // overwritten by data/calibration/pump-<unit>.json at calibration
constexpr int STALL_MA = 2500;
constexpr unsigned long OFFLINE_STIR_EVERY_MS = 8UL * 3600UL * 1000UL;
constexpr int MAX_BUFFERED = 120;
