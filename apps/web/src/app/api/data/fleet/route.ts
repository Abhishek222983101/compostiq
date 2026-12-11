export async function GET() {
  return Response.json({ units: [], totals: { wet_in_today_kg: 0, active_batches: 0, corrections_today: 0, improved_today: 0, open_alerts: 0 }, as_of: new Date().toISOString() });
}
