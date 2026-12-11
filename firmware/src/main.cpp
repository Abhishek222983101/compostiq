// CompostIQ unit. Rules of this file:
//  1. Outputs are LOW before anything else runs (boot-safe). 2. Every actuator start goes through safetyDecide(). 3. The server only asks.
//  4. The secret lives only in NVS and is never printed. 5. Offline: keep stirring on schedule, never spray.
#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <Preferences.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <HX711.h>
#include <Wire.h>
#include <Adafruit_INA219.h>
#include <ArduinoJson.h>
#include <mbedtls/md.h>
#include <mbedtls/sha256.h>
#include <time.h>
#include "config.h"
#include "safety.h"

extern const uint8_t rootca_crt_bundle_start[] asm("_binary_x509_crt_bundle_start");

OneWire ow(PIN_ONEWIRE); DallasTemperature probes(&ow); HX711 scale; Adafruit_INA219 ina; Preferences nvs;
String unitCode, host, secretHex;
struct Reading { uint32_t seq; uint32_t ts; float core, amb; int moist; long weight; int motor_ma; bool lidOpen; };
Reading buf[MAX_BUFFERED]; int nbuf = 0; uint32_t seq = 0;
struct Ev { uint32_t seq; uint32_t ts; char type[16]; char id[30]; char a[24]; int v; }; Ev evs[24]; int nev = 0;
Running running = RUN_NONE; unsigned long runEnd = 0, overSince = 0, lastRead = 0, lastOkSend = 0, lastStirAt = 0; String runId; int runKind = 0; int runVal = 0;
float waterToday = 0; int dayNo = -1;

static String hex(const uint8_t* b, size_t n) { String s; for (size_t i = 0; i < n; i++) { char t[3]; sprintf(t, "%02x", b[i]); s += t; } return s; }
static String sha256Hex(const String& m) { uint8_t o[32]; mbedtls_sha256((const uint8_t*)m.c_str(), m.length(), o, 0); return hex(o, 32); }
static String hmacHex(const String& key, const String& msg) { uint8_t o[32]; mbedtls_md_hmac(mbedtls_md_info_from_type(MBEDTLS_MD_SHA256), (const uint8_t*)key.c_str(), key.length(), (const uint8_t*)msg.c_str(), msg.length(), o); return hex(o, 32); }

static void outputsOff() { digitalWrite(PIN_MOTOR, LOW); digitalWrite(PIN_PUMP, LOW); }
static bool lidOpen() { return digitalRead(PIN_LID) == HIGH; }
static bool estop() { return digitalRead(PIN_ESTOP) == HIGH; }
static float median5(float (*f)()) { float v[5]; for (int i = 0; i < 5; i++) { v[i] = f(); delay(5); } for (int i = 0; i < 4; i++) for (int j = 0; j < 4 - i; j++) if (v[j] > v[j + 1]) { float t = v[j]; v[j] = v[j + 1]; v[j + 1] = t; } return v[2]; }
static float rdMoist() { return analogRead(PIN_MOIST); }
static float rdWeight() { return scale.is_ready() ? scale.read() : NAN; }

static SafetyState state(float core) {
  const bool online = WiFi.status() == WL_CONNECTED && millis() - lastOkSend < 3 * READ_INTERVAL_MS;
  return { lidOpen(), estop(), digitalRead(PIN_FLOAT) == LOW ? 5.0f : 0.0f, waterToday, core, NAN, online, running, (int)ina.getCurrent_mA(), STALL_MA };
}
static void pushEv(const char* type, const char* id, const char* a, int v) { if (nev < 24) { Ev& e = evs[nev++]; e.seq = seq; e.ts = time(nullptr); strlcpy(e.type, type, sizeof e.type); strlcpy(e.id, id, sizeof e.id); strlcpy(e.a, a, sizeof e.a); e.v = v; } }

static void startAction(const String& id, const char* kind, int val, float core) {
  SafetyRequest r = { strcmp(kind, "spray") == 0 ? REQ_SPRAY : REQ_STIR, strcmp(kind, "stir") == 0 ? val : 0, strcmp(kind, "spray") == 0 ? val : 0 };
  Decision d = safetyDecide(state(core), r);
  if (!d.allow) { pushEv("cmd_refused", id.c_str(), d.reason, 0); return; }
  if (r.kind == REQ_STIR) { for (int i = 0; i < 3; i++) { digitalWrite(PIN_BUZZER, HIGH); delay(150); digitalWrite(PIN_BUZZER, LOW); delay(150); } delay(1500); if (lidOpen() || estop()) { pushEv("cmd_refused", id.c_str(), "lid_open", 0); return; } }
  running = r.kind == REQ_STIR ? RUN_STIR : RUN_SPRAY; runId = id; runVal = val; runKind = r.kind;
  unsigned long ms = r.kind == REQ_STIR ? (unsigned long)val * 1000UL : (unsigned long)(((val / 1000.0f) * 1000.0f / PUMP_ML_PER_S) * 1000.0f);
  runEnd = millis() + ms; overSince = 0; digitalWrite(r.kind == REQ_STIR ? PIN_MOTOR : PIN_PUMP, HIGH); pushEv("cmd_started", id.c_str(), "", 0);
}
static void stopAction(const char* why, bool done) {
  outputsOff();
  if (runId.length()) { if (done) { pushEv("cmd_done", runId.c_str(), runKind == REQ_SPRAY ? "spray" : "stir", runVal); if (runKind == REQ_SPRAY) waterToday += runVal / 1000.0f; else lastStirAt = millis(); } else pushEv("cmd_refused", runId.c_str(), why, 0); }
  running = RUN_NONE; runId = "";
}
/** Called every loop pass (~10 ms): lid, e-stop and stall are checked while anything runs. */
static void supervise() {
  if (running == RUN_NONE) return;
  SafetyState s = state(NAN);
  if (lidOpen()) { StopResult r = safetyOnEvent(s, { EV_LID_OPEN, 0, 0 }); if (r.stop) return stopAction(r.reason, false); }
  if (estop()) { StopResult r = safetyOnEvent(s, { EV_ESTOP, 0, 0 }); if (r.stop) return stopAction(r.reason, false); }
  if (running == RUN_STIR) { int ma = (int)ina.getCurrent_mA(); if (ma > STALL_MA) { if (!overSince) overSince = millis(); StopResult r = safetyOnEvent(s, { EV_MOTOR_CURRENT, ma, (int)(millis() - overSince) }); if (r.stop) return stopAction(r.reason, false); } else overSince = 0; }
  if ((long)(millis() - runEnd) >= 0) stopAction("", true);
}

static void takeReading() {
  probes.requestTemperatures(); float tc = probes.getTempCByIndex(0), ta = probes.getTempCByIndex(1);
  Reading r = { ++seq, (uint32_t)time(nullptr), tc, ta, (int)median5(rdMoist), (long)median5(rdWeight), (int)ina.getCurrent_mA(), lidOpen() };
  if (nbuf < MAX_BUFFERED) buf[nbuf++] = r; else { memmove(buf, buf + 1, sizeof(Reading) * (MAX_BUFFERED - 1)); buf[MAX_BUFFERED - 1] = r; }
}

static bool send() {
  if (nbuf == 0 || WiFi.status() != WL_CONNECTED || secretHex.length() != 64) return false;
  JsonDocument doc; doc["unit"] = unitCode; doc["fw"] = "0.1.0"; doc["seq_from"] = buf[0].seq; doc["seq_to"] = buf[nbuf - 1].seq;
  JsonArray rs = doc["readings"].to<JsonArray>();
  for (int i = 0; i < nbuf; i++) { JsonObject o = rs.add<JsonObject>(); o["seq"] = buf[i].seq; o["ts"] = buf[i].ts; if (isnan(buf[i].core)) o["t_core"] = nullptr; else o["t_core"] = buf[i].core; if (isnan(buf[i].amb)) o["t_amb"] = nullptr; else o["t_amb"] = buf[i].amb; o["moist_raw"] = buf[i].moist; o["weight_raw"] = buf[i].weight; o["motor_ma"] = buf[i].motor_ma; o["lid"] = buf[i].lidOpen ? "open" : "closed"; }
  JsonArray es = doc["events"].to<JsonArray>();
  for (int i = 0; i < nev; i++) { JsonObject o = es.add<JsonObject>(); o["seq"] = max<uint32_t>(buf[0].seq, min<uint32_t>(evs[i].seq, buf[nbuf - 1].seq)); o["ts"] = evs[i].ts; o["type"] = evs[i].type; JsonObject d = o["data"].to<JsonObject>(); if (evs[i].id[0]) d["id"] = evs[i].id; if (strcmp(evs[i].type, "cmd_refused") == 0) d["reason"] = evs[i].a; if (strcmp(evs[i].type, "cmd_done") == 0) { d["kind"] = evs[i].a; if (strcmp(evs[i].a, "spray") == 0) d["ml"] = evs[i].v; else d["secs"] = evs[i].v; } }
  String body; serializeJson(doc, body);
  uint32_t ts = time(nullptr); String sig = "v1=" + hmacHex(secretHex, unitCode + "." + String(ts) + "." + sha256Hex(body));
  WiFiClientSecure tls; tls.setCACertBundle(rootca_crt_bundle_start); HTTPClient http; http.begin(tls, "https://" + host + "/api/device/ingest");
  http.addHeader("content-type", "application/json"); http.addHeader("x-ciq-unit", unitCode); http.addHeader("x-ciq-timestamp", String(ts)); http.addHeader("x-ciq-signature", sig);
  int code = http.POST(body); String resp = code > 0 ? http.getString() : ""; http.end();
  if (code == 200) {
    JsonDocument r; if (!deserializeJson(r, resp)) { nbuf = 0; nev = 0; lastOkSend = millis(); for (JsonObject c : r["commands"].as<JsonArray>()) startAction(c["id"].as<String>(), c["kind"] | "stir", strcmp(c["kind"] | "", "spray") == 0 ? (int)c["params"]["ml"] : (int)c["params"]["secs"], buf[0].core); }
    return true;
  }
  if (code == 409) { JsonDocument r; if (!deserializeJson(r, resp)) { uint32_t exp = r["expected_seq"] | 0; if (exp) { int keep = 0; for (int i = 0; i < nbuf; i++) if (buf[i].seq >= exp) buf[keep++] = buf[i]; nbuf = keep; } } }
  return false;
}

static void serialCmd() {
  if (!Serial.available()) return;
  String l = Serial.readStringUntil('\n'); l.trim();
  if (l.startsWith("set secret ")) { nvs.putString("secret", l.substring(11)); Serial.println("secret stored"); }
  else if (l.startsWith("set ssid ")) { nvs.putString("ssid", l.substring(9)); Serial.println("ssid stored"); }
  else if (l.startsWith("set pass ")) { nvs.putString("pass", l.substring(9)); Serial.println("pass stored"); }
  else if (l.startsWith("set unit ")) { nvs.putString("unit", l.substring(9)); Serial.println("unit stored"); }
  else if (l.startsWith("set host ")) { nvs.putString("host", l.substring(9)); Serial.println("host stored"); }
  else if (l == "status") Serial.printf("unit=%s wifi=%d seq=%u buffered=%d secret=%s\n", unitCode.c_str(), WiFi.status() == WL_CONNECTED, seq, nbuf, secretHex.length() == 64 ? "set" : "MISSING");
  else if (l == "reboot") ESP.restart();
}

void setup() {
  pinMode(PIN_MOTOR, OUTPUT); pinMode(PIN_PUMP, OUTPUT); outputsOff();   // FIRST: boot-safe
  pinMode(PIN_LID, INPUT_PULLUP); pinMode(PIN_FLOAT, INPUT_PULLUP); pinMode(PIN_ESTOP, INPUT_PULLDOWN); pinMode(PIN_BUZZER, OUTPUT); pinMode(PIN_LED, OUTPUT);
  Serial.begin(115200); Wire.begin(21, 22); ina.begin(); probes.begin(); scale.begin(PIN_HX_DT, PIN_HX_SCK);
  nvs.begin("ciq", false); unitCode = nvs.getString("unit", "PWI-A"); host = nvs.getString("host", "compostiq.vercel.app"); secretHex = nvs.getString("secret", ""); seq = nvs.getUInt("seq", 0);
  String ssid = nvs.getString("ssid", ""); if (ssid.length()) { WiFi.mode(WIFI_STA); WiFi.begin(ssid.c_str(), nvs.getString("pass", "").c_str()); }
  configTime(0, 0, "pool.ntp.org", "time.google.com");
  pushEv("boot", "", "power_on", 0);
}

void loop() {
  serialCmd(); supervise();
  if (millis() - lastRead >= READ_INTERVAL_MS && running == RUN_NONE) { lastRead = millis(); takeReading(); nvs.putUInt("seq", seq); send(); digitalWrite(PIN_LED, !digitalRead(PIN_LED)); }
  const bool offline = millis() - lastOkSend > 3 * READ_INTERVAL_MS;
  if (offline && running == RUN_NONE && millis() - lastStirAt > OFFLINE_STIR_EVERY_MS) { lastStirAt = millis(); startAction("offline-schedule", "stir", 120, NAN); }
  int d = (time(nullptr) / 86400); if (d != dayNo) { dayNo = d; waterToday = 0; }
  delay(10);
}
