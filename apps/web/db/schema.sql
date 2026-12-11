-- CompostIQ schema (Neon Postgres 17). Idempotent: safe to run repeatedly.
-- Append-only tables are protected by triggers; only the migration role may disable them (tools/tamper.mjs does, on purpose, for the demo).

create table if not exists societies (
  code text primary key, name text not null, ward text, city text not null default 'Mumbai',
  lat double precision not null, lng double precision not null,
  bwg_status text not null default 'unknown' check (bwg_status in ('yes','no','unknown')),
  demo boolean not null default true
);

create table if not exists units (
  code text primary key check (code ~ '^[A-Z]{3}-[A-Z]$'),
  society text not null references societies(code),
  kind text not null check (kind in ('real','simulated','replay')),
  label text not null, fw_version text, last_seq bigint not null default 0,
  last_seen_at timestamptz, status text not null default 'offline' check (status in ('online','offline','fault')),
  interval_s int not null default 60,
  profile jsonb not null default '{}'::jsonb,
  secret_enc bytea, secret_fp text,
  created_at timestamptz not null default now()
);

alter table units add column if not exists ticked_at timestamptz;
create table if not exists calibrations (
  id bigserial primary key, unit text not null references units(code),
  sensor text not null check (sensor in ('moisture','load','temp_core','temp_amb','pump','motor')),
  model text not null, params jsonb not null, n int, r2 real, method text, evidence text,
  valid_from timestamptz not null default now()
);

create table if not exists batches (
  code text primary key, society text not null references societies(code), unit text not null references units(code),
  stage text not null default 'active' check (stage in ('active','curing','ready','harvested','packaged')),
  source text, start_mass_g int, final_mass_g int,
  opened_at timestamptz not null, intake_closed_at timestamptz, harvested_at timestamptz,
  grade text check (grade in ('A','B','C')), head_seq int not null default 0, head_hash text not null default repeat('0',64),
  sim boolean not null default false
);
alter table batches add column if not exists phase text;
alter table batches add column if not exists phase_since timestamptz;
alter table batches add column if not exists state jsonb not null default '{}'::jsonb;
alter table batches add column if not exists state_at timestamptz;
create index if not exists batches_unit_idx on batches(unit, opened_at desc);

create table if not exists readings (
  unit text not null references units(code), seq bigint not null, ts timestamptz not null,
  t_core double precision, t_amb double precision, moist_raw int, moist_pct double precision, weight_g int, motor_ma int, lid text, batch text,
  flags text[] not null default '{}',
  primary key (unit, seq)
);
create index if not exists readings_unit_ts on readings(unit, ts desc);
create index if not exists readings_batch_ts on readings(batch, ts);

create table if not exists batch_events (
  batch text not null references batches(code), seq int not null, ts timestamptz not null,
  type text not null, actor text not null, payload jsonb not null,
  prev_hash char(64) not null, hash char(64) not null unique,
  primary key (batch, seq)
);

create table if not exists quarantine (
  id bigserial primary key, unit text, received_at timestamptz not null default now(),
  reason text not null check (reason in ('bad_sig','replay','gap','ts_window','malformed','unknown_unit','too_large')),
  detail text, raw_body text, headers jsonb
);

create table if not exists commands (
  id text primary key, unit text not null references units(code), batch text references batches(code),
  kind text not null check (kind in ('stir','spray')), params jsonb not null,
  status text not null default 'queued' check (status in ('queued','sent','started','done','refused','expired')),
  refused_reason text, requested_by text not null, created_at timestamptz not null default now(),
  sent_at timestamptz, done_at timestamptz, expires_at timestamptz not null
);
create index if not exists commands_unit_status on commands(unit, status);

create table if not exists corrections (
  id text primary key, batch text not null references batches(code), kind text not null check (kind in ('water','dry')),
  recommendation jsonb not null, command_id text, before jsonb not null, after jsonb,
  outcome text check (outcome in ('improved','no_change','worse','pending')) default 'pending',
  created_at timestamptz not null default now(), measured_at timestamptz, by_user text
);
create index if not exists corrections_batch on corrections(batch, created_at desc);

create table if not exists anomalies (
  id bigserial primary key, unit text not null references units(code), batch text, code text not null,
  severity text not null check (severity in ('info','warn','risk')), detail jsonb not null default '{}'::jsonb, suggested text not null,
  opened_at timestamptz not null default now(), closed_at timestamptz, verdict text check (verdict in ('true','false_alarm'))
);
create index if not exists anomalies_open on anomalies(unit, code) where closed_at is null;

create table if not exists inspections (
  id text primary key, batch text not null references batches(code), by_user text not null,
  checklist jsonb not null, germination jsonb, lab jsonb, result text not null check (result in ('pass','fail')),
  notes text, gi real, created_at timestamptz not null default now()
);
create table if not exists inspection_photos (
  id text primary key, inspection text not null references inspections(id), mime text not null check (mime in ('image/jpeg','image/png','image/webp')),
  data bytea not null check (octet_length(data) <= 400000), created_at timestamptz not null default now()
);

create table if not exists bags (
  code text primary key, batch text not null references batches(code), society text not null references societies(code),
  qty_g int not null check (qty_g > 0), status text not null default 'stock' check (status in ('stock','listed','sold','reused')),
  created_at timestamptz not null default now()
);

create table if not exists buyers (
  id text primary key, name text not null, kind text not null, lat double precision not null, lng double precision not null,
  min_kg real not null, max_kg real not null, grades text[] not null, reliability real not null, demo boolean not null default true
);
alter table buyers alter column min_kg type real, alter column max_kg type real;
create table if not exists listings (
  id text primary key, society text not null references societies(code), batch text not null references batches(code),
  grade text not null check (grade in ('A','B')), qty_g int not null check (qty_g >= 0), qty_left_g int not null check (qty_left_g >= 0),
  price_low int not null, price_high int not null, status text not null default 'open' check (status in ('open','sold_out','closed')),
  created_at timestamptz not null default now(), check (qty_left_g <= qty_g)
);
create table if not exists orders (
  id text primary key, listing text references listings(id), buyer text references buyers(id), society text not null references societies(code),
  batch text not null references batches(code), qty_g int not null check (qty_g > 0), kind text not null check (kind in ('sale','internal_reuse')),
  status text not null default 'placed' check (status in ('placed','fulfilled','cancelled')), placed_by text not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists estimates (
  id bigserial primary key, batch text not null references batches(code), payload jsonb not null, created_at timestamptz not null default now()
);
create index if not exists estimates_batch on estimates(batch, created_at desc);
create table if not exists drills (
  id text primary key, unit text not null references units(code), steps jsonb not null, started_by text not null, created_at timestamptz not null default now()
);
create table if not exists audit_log (
  id bigserial primary key, at timestamptz not null default now(), actor text not null, action text not null, target text, detail jsonb
);

-- ----- append-only: nothing may UPDATE or DELETE these rows -----
create or replace function forbid_change() returns trigger language plpgsql as $$
begin raise exception 'append-only table %: % is not allowed', tg_table_name, tg_op using errcode = '42501'; end $$;
do $$ declare t text; begin
  foreach t in array array['batch_events','audit_log'] loop
    execute format('drop trigger if exists %I on %I', t || '_append_only', t);
    execute format('create trigger %I before update or delete on %I for each row execute function forbid_change()', t || '_append_only', t);
  end loop;
end $$;

-- A batch head may only move forward by exactly one event.
create or replace function head_moves_forward() returns trigger language plpgsql as $$
begin
  if new.head_seq <> old.head_seq and new.head_seq <> old.head_seq + 1 then raise exception 'batch head must advance by one'; end if;
  return new;
end $$;
drop trigger if exists batches_head_forward on batches;
create trigger batches_head_forward before update on batches for each row execute function head_moves_forward();
