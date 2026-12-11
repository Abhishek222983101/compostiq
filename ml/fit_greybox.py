#!/usr/bin/env python3
"""Fits the maturity model's speed constant (k20) on SIMULATED batches and measures conformal residuals. Standard library only.
Run:  node ../packages/engine ... (see README)  ->  python3 fit_greybox.py
HONEST LIMIT: the simulator and the model share assumptions (Haug-style temperature factor), so agreement here is expected and is NOT validation.
Real validation needs real batches with a germination test (see docs/03-SYSTEM/PROTOTYPE-ARCHITECTURE.md)."""
import json, math, statistics, sys, pathlib

HERE = pathlib.Path(__file__).parent
def fT(T): return max(0.0, 1.066 ** (T - 20) - 1.21 ** (T - 60))
def fM(m):
    if m < 20: return 0.05
    if m < 45: return 0.05 + (m - 20) / 25 * 0.95
    if m <= 65: return 1.0
    if m <= 80: return 1 - (m - 65) / 15 * 0.8
    return 0.2

def eff_series(hours):
    s, out = 0.0, []
    for h in hours:
        s += fT(h["core"]) * fM(h["moist"]) / 24
        out.append(s)
    return out

def sse(k, eff, truth): return sum((1 - math.exp(-k * e) - t) ** 2 for e, t in zip(eff, truth))
def fit_k(eff, truth, lo=0.001, hi=0.5):
    g = (math.sqrt(5) - 1) / 2
    a, b = lo, hi
    c, d = b - g * (b - a), a + g * (b - a)
    for _ in range(80):
        if sse(c, eff, truth) < sse(d, eff, truth): b = d
        else: a = c
        c, d = b - g * (b - a), a + g * (b - a)
    return (a + b) / 2

def days_to(series, thr, key):
    for i, v in enumerate(series):
        if v >= thr: return i / 24
    return None

def main():
    batches = json.loads((HERE / "data" / "sim_batches.json").read_text())
    fit_set, cal_set = batches[::2], batches[1::2]
    ks = []
    for b in fit_set:
        hrs = b["hourly"]; ks.append(fit_k(eff_series(hrs), [h["truth"] for h in hrs]))
    k_med = statistics.median(ks)
    k_q = sorted(ks)
    # conformal: absolute residual of progress on held-out batches (after day 3), 90th percentile
    res, day_err = [], []
    for b in cal_set:
        hrs = b["hourly"]; eff = eff_series(hrs)
        for i, (e, h) in enumerate(zip(eff, hrs)):
            if i >= 72: res.append(abs((1 - math.exp(-k_med * e)) - h["truth"]))
        pred = days_to([1 - math.exp(-k_med * e) for e in eff], 0.85, "p"); true = days_to([h["truth"] for h in hrs], 0.85, "t")
        if pred is not None and true is not None: day_err.append(pred - true)
    res.sort(); q90 = res[int(0.9 * (len(res) - 1))]
    p10, p90 = k_q[int(0.1 * (len(k_q) - 1))], k_q[int(0.9 * (len(k_q) - 1))]
    out = {"model": "greybox-v0.1", "data": "simulated only", "n_fit": len(fit_set), "n_calibration": len(cal_set), "k20_median": round(k_med, 5), "k20_p10": round(p10, 5), "k20_p90": round(p90, 5), "conformal_progress_halfwidth_90": round(q90, 4), "days_to_ready_error_mean": round(statistics.mean(day_err), 2) if day_err else None, "days_to_ready_error_sd": round(statistics.pstdev(day_err), 2) if len(day_err) > 1 else None, "engine_default_k20": 0.022}
    (HERE / "out").mkdir(exist_ok=True)
    (HERE / "out" / "maturity-fit.json").write_text(json.dumps(out, indent=2))
    default = 0.022
    reading = (f"the fitted k₂₀ ({k_med:.4f}) is {'below' if k_med < default else 'above'} the engine default ({default}). "
               "The label here is the simulator's own fraction of substrate consumed, not a measured maturity, so this only shows the model can follow the simulator. "
               "The engine keeps its default, with a wide range (spread ×0.9 to ×1.12, widened ×1.5 for batches younger than 3 days), until real batches exist.")
    de_m = out["days_to_ready_error_mean"]; de_s = out["days_to_ready_error_sd"]
    de = "n/a (the 85 % mark was not reached in 30 simulated days)" if de_m is None else f"{de_m} and {de_s} days"
    report = f"""# ml/report.md: maturity model fit (simulated data only)

**This is not validation.** The simulator and the model share assumptions, so agreement is expected. Real batches with a germination test are needed before any claim about accuracy.

| Item | Value |
|---|---|
| Fit set / calibration set | {len(fit_set)} / {len(cal_set)} simulated batches, 30 days each |
| k₂₀ fitted per batch, median | {k_med:.4f} per day |
| k₂₀ spread, 10th to 90th percentile | {p10:.4f} to {p90:.4f} |
| Engine default k₂₀ | 0.022 (initial value, flagged to verify) |
| Conformal 90 % half-width on progress | ±{q90:.3f} (held-out simulated batches, after day 3) |
| Days-to-85 % error, mean and sd | {de} |

Reading: {reading}

How to recompute: `cd packages/engine && npx tsx ../../ml/export_sim.mts` (point its output at `ml/data/sim_batches.json`), then `python3 ml/fit_greybox.py`.
"""
    (HERE / "report.md").write_text(report)
    print(report)

if __name__ == "__main__": sys.exit(main())
