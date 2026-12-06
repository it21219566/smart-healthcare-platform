"use client";

import { FileText, ExternalLink } from "lucide-react";
import { patientService } from "@/services/patientService";

export default function MedicalReportsCard({ reports = [] }) {
  return (
    <section className="rounded-2xl border border-[#D8E2DF] bg-white">
      <div className="border-b border-[#D8E2DF] p-6">
        <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]">
          Submitted medical reports
        </h2>
        <p className="mt-1 text-[13px] text-[#4B615D]">
          Files attached during consultation bookings are listed here for quick reference.
        </p>
      </div>

      {reports.length === 0 ? (
        <div className="p-6 text-[15px] text-[#4B615D]">
          No medical reports submitted yet. Attach lab tests or scans while booking a specialist.
        </div>
      ) : (
        <ul className="divide-y divide-[#D8E2DF]">
          {reports.map((r) => (
            <li
              key={r.id}
              className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E6F3F1] text-[#0D6E63]">
                  <FileText className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-[#102421]">
                    {r.reportName}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[#4B615D] tabular-nums">
                    {r.appointmentId ? `Appointment #${r.appointmentId} · ` : ""}
                    {r.description || "Medical report"}
                  </p>
                </div>
              </div>

              <a
                href={patientService.getReportDownloadUrl(r.id)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3.5 py-2 text-[13px] font-semibold text-[#0D6E63] transition-[background-color,border-color] duration-150 ease-out hover:border-[#0D6E63] hover:bg-[#E6F3F1]"
              >
                View report
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}