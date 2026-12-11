---
doc: integrations
status: planned
last_updated: 2026-12-11
---

# CompostIQ integrations
| Integration | Prototype | Vision | Needs from owner | Status |
|---|---|---|---|---|
| Neon Postgres (+ timescaledb) | ✅ main DB | ✅ | Neon project/approval (Q-13) | planned |
| Neon Auth | ✅ email OTP, 4 demo roles | phone OTP | — | planned |
| Vercel | ✅ hosting + optional cron for simulator | ✅ web | Vercel account/team | planned |
| ESP32 → HTTPS ingest | ✅ HMAC-signed | MQTT (EMQX) + ECDSA | Wi-Fi at the venue (Q-03) | planned |
| LLM (vision check, copilot) | ⭐ fixture by default | ✅ | Provider + key (Q-10) | open |
| Object storage (photos, lab PDFs) | ✅ Vercel Blob or Neon storage `[decide at P8]` | S3-compatible | — | open |
| CPCB centralised SWM portal | ❌ (we export data in our own format) | export in portal fields; API if published | — | research (Q-05) |
| WhatsApp Business Cloud API | ❌ | ✅ operator tasks, resident reports | Meta business account | vision |
| UPI payment links | ❌ | ✅ marketplace | Payment gateway account | vision |
| OpenTimestamps / RFC 3161 TSA | ❌ | ✅ daily anchor | — | vision |
| OWC vendor machines (Modbus/MQTT bridge) | ❌ | ✅ "CompostIQ inside" | Vendor partner | vision |

**Rules:** no paid calls in dev or tests; secrets only in `.env`; every integration has a fixture or mock so the demo runs without it.
