import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { StatusClient } from "@/components/pages/StatusClient";
export const metadata: Metadata = { title: "Status" };
export default function StatusPage() {
  return (<><PageHeader eyebrow="Status" title="Is it alive right now?">Database latency, the last signed reading, what the ingest set aside, and each unit&apos;s last report. Refreshes every 10 seconds.</PageHeader><Section><StatusClient /></Section></>);
}
