# firmware/

Arduino-ESP32 firmware for the CompostIQ unit, plus the safety table it shares with the TypeScript engine.

| File | What |
|---|---|
| `lib/safety/safety.{h,cpp}` | The interlock decision table (pure C++, no Arduino includes). Mirrors `packages/engine/src/safety.ts` |
| `lib/safety/vectors_generated.h` | Generated from `packages/engine/src/safety-vectors.json` by `tools/gen-safety-vectors.mjs`. Do not edit |
| `test/test_safety.cpp` | Runs all 19 shared vectors against the C++ table. `make -C firmware test` |
| `src/main.cpp` | Sensors, supervision loop, signed HTTPS send, command handling, offline behaviour |
| `src/config.h` | Pin map and constants |
| `platformio.ini` | Build for `esp32dev` |

## Status (honest)
- Native safety tests: **run and passing** (19 of 19).
- `src/main.cpp`: **written, not yet compiled or flashed** on real hardware. Build and bench steps are in `docs/03-SYSTEM/HARDWARE.md` and `docs/04-DELIVERY/CURRENT-STATE.md`.

## Provision a unit
```bash
node tools/provision-unit.mjs PWI-A --real     # prints the secret once, marks the unit real, stops its simulator
pio run -t upload && pio device monitor        # then, in the serial monitor:
set ssid <wifi>     set pass <password>     set unit PWI-A     set secret <the secret>     status
```
The secret is stored only in the ESP32's NVS. The monitor never prints it.

## Rules the firmware follows
1. Outputs are LOW before anything else runs. 2. Every start goes through `safetyDecide()`. 3. Lid, e-stop and stall are checked every 10 ms while anything runs. 4. Offline: keep stirring on schedule, never spray. 5. A 409 from the server makes the unit resend from `expected_seq`.
