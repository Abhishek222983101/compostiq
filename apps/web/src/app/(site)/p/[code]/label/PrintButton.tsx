"use client";
import { Printer } from "lucide-react";
export function PrintButton() { return <button onClick={() => window.print()} className="inline-flex h-11 items-center gap-2 rounded-md bg-brand px-5 text-[15px] font-medium text-brand-ink hover:bg-brand-hover"><Printer className="size-4" aria-hidden />Print or save as PDF</button>; }
