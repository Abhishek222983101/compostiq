---
doc: data-model
status: planned
last_updated: 2026-12-11
---

# CompostIQ data model (prototype, Neon Postgres + Drizzle)
Vision schema: `VISION-ARCHITECTURE.md §10`. This is the prototype's. IDs are ULIDs (text) unless noted. All times `timestamptz`. Tenant column on every tenant table: `society_id` (RLS key).

```mermaid
erDiagram
    orgs ||--o{ societies : has
    societies ||--o{ units : has
    units ||--o{ readings : sends
    units ||--o{ commands : receives
    units ||--o{ calibrations : has
    societies ||--o{ batches : owns
    units ||--o{ batches : runs
    batches ||--o{ batch_events : "chain of"
    batches ||--o{ corrections : has
    batches ||--o{ inspections : has
    batches ||--o{ estimates : has
    batches ||--o{ inventory_moves : produces
    batches ||--o{ listings : "listed as"
    listings ||--o{ orders : gets
    buyers ||--o{ orders : places
    users ||--o{ memberships : has
    societies ||--o{ memberships : grants
```

## Tables
| Table | Key columns | Notes |
|---|---|---|
| `orgs` | id, name, kind (`platform`/`society_org`) | |
| `societies` | id, org_id, code (`PWI`), name, ward, city, lat, lng, bwg_status (`yes`/`no`/`unknown`) | Demo societies are fictional and labelled |
| `units` | id, society_id, code (`PWI-A`), kind (`real`/`simulated`/`replay`), fw_version, last_seq bigint, last_seen_at, status (`online`/`offline`/`fault`), control_profile jsonb (intervals, caps, target band, auto_mode false) | `kind` drives the UI chip |
| `unit_secrets` | unit_id pk, secret_enc bytea, secret_sha256 text, created_at, rotated_at | Never selected by app routes except ingest verification |
| `calibrations` | id, unit_id, sensor (`moisture`/`load`/`temp_core`/`temp_amb`/`pump`/`motor`), model (`linear`/`quadratic`/`offset`), params jsonb, n, r2, method text, evidence_path, valid_from | Latest `valid_from ≤ reading ts` applies |
| `readings` | (unit_id, seq) pk, ts, t_core_c, t_amb_c, moist_raw int, moist_pct real, load_raw int, weight_g int, motor_ma int, lid text, batch_id | Hypertable on `ts` if timescaledb enabled (D-07); raw + calibrated both kept |
| `quarantine` | id, unit_code, received_at, reason (`bad_sig`/`replay`/`gap`/`ts_window`/`malformed`), raw_body text, headers jsonb | Never dropped silently |
| `batches` | id, code unique, society_id, unit_id, stage, source text (wing), waste_type text[], start_mass_g, opened_at, intake_closed_at, harvested_at, final_mass_g, grade, head_hash, head_seq | `stage` enum per SYSTEM-ARCHITECTURE §4 |
| `batch_events` | (batch_id, seq) pk, type, actor_kind, actor_ref, payload jsonb, prev_hash char(64), hash char(64), created_at | **Append-only** (trigger + grants). Types listed below |
| `commands` | id, unit_id, batch_id, kind (`stir`/`spray`), params jsonb, status, refused_reason, requested_by, created_at, sent_at, done_at, expires_at | |
| `corrections` | id, batch_id, recommendation jsonb, command_id, before jsonb, after jsonb, outcome, created_at, measured_at | |
| `anomalies` | id, unit_id, batch_id, code, severity, detail jsonb, suggested jsonb, opened_at, closed_at, verdict (`true`/`false_alarm`/null), verdict_by | Verdicts become labels for later ML |
| `estimates` | id, batch_id, what (`maturity`/`output`/`co2e`), value jsonb, range jsonb, reasons text[], model_version, created_at | Latest per (batch, what) shown |
| `inspections` | id, batch_id, by_user, checklist jsonb, germination jsonb {seeds, germinated_sample, germinated_control, root_len_sample, root_len_control, gi}, photo_paths text[], result, created_at | GI = (G_s/G_c) × (L_s/L_c) × 100 |
| `lab_reports` | id, batch_id, lab_name, file_path, params jsonb, meets_fco bool, fco_version | Optional |
| `inventory_moves` | id, society_id, batch_id, bag_code, kind (`harvest`/`package`/`reuse`/`sale`/`loss`), qty_g (signed), order_id, created_at | Append-only; stock = sum |
| `buyers` | id, name, kind (`nursery`/`farm`/`landscaper`/`society_garden`), lat, lng, needs jsonb {min_kg, max_kg, grades[]}, reliability real, demo bool | |
| `listings` | id, society_id, batch_id, qty_g, grade, price_band jsonb {low, high, verified}, status | |
| `orders` | id, listing_id, buyer_id, qty_g, kind (`sale`/`internal_reuse`), status, created_at, updated_at | Status changes also go into the batch's passport |
| `users` / `memberships` | users: id, name, email, lang · memberships: user_id, society_id (null = platform), role (`society_admin`/`operator`/`buyer`/`platform_admin`) | Neon Auth user id linked |
| `audit_log` | id, actor_id, action, target, at, ip | Append-only |

## Batch event types (payload essentials)
`batch_opened` {source, unit} · `intake` {weight_g, photo?} · `intake_closed` {start_mass_g} · `readings_hour` {hour, n, t_core:{min,max,mean}, moist:{…}, weight:{…}, raw_sha256} · `stir_done` {cmd_id?, secs, trigger} · `spray_done` {cmd_id, ml} · `dry_added` {kg, by} · `cmd_refused` {cmd_id, reason} · `fault` {code} · `anomaly` {code, severity} · `correction` {before, action, after, outcome} · `estimate` {what, range, model_version} · `stage_changed` {from, to, by, inspection_id?} · `inspection` {result, gi?} · `harvest` {final_mass_g, method} · `packaged` {bags:[codes]} · `listed` {listing_id} · `order` {order_id, qty_g, kind, status}

## RLS sketch
```sql
alter table batches enable row level security;
create policy tenant_read on batches for select
  using (society_id = any (string_to_array(current_setting('app.society_ids', true), ',')));
-- platform_admin sessions set app.society_ids to all ids; buyers get no rows here (they read listings + public passports only)
create function forbid_change() returns trigger language plpgsql as $$ begin raise exception 'append-only'; end $$;
create trigger batch_events_append_only before update or delete on batch_events for each row execute function forbid_change();
```
