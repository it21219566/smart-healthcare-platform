"use client";

import { FileCheck2 } from "lucide-react";

function parseMedications(raw) {
  if (!raw) return [];

  if (Array.isArray(raw)) {
    return raw
      .map((item) => ({
        medication: String(item.medication || item.name || "").trim(),
        dosage: String(item.dosage || "").trim(),
      }))
      .filter((item) => item.medication || item.dosage);
  }

  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];

    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => ({
              medication: String(item.medication || item.name || "").trim(),
              dosage: String(item.dosage || "").trim(),
            }))
            .filter((item) => item.medication || item.dosage);
        }
      } catch (_) {
        // Fall through to legacy plain-text parser
      }
    }

    return trimmed
      .split(/\r?\n|;/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split(/\s+-\s+/);
        if (parts.length >= 2) {
          return {
            medication: parts[0].trim(),
            dosage: parts.slice(1).join(" - ").trim(),
          };
        }
        return { medication: line, dosage: "" };
      });
  }

  return [];
}

function formatIssuedDate(value) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-LK", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function PatientPrescriptionsCard({
  prescriptions = [],
  appointments = [],
}) {
  const appointmentsById = Object.fromEntries(
    appointments.map((apt) => [apt.id, apt])
  );

  return (
    <section
      aria-labelledby="digital-prescriptions-heading"
      className="overflow-hidden rounded-2xl border border-[#D8E2DF] border-t-4 border-t-[#0D6E63] bg-white"
    >
      <div className="flex flex-col gap-1 border-b border-[#D8E2DF] bg-[#FAFBFB] p-6 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h2
            id="digital-prescriptions-heading"
            className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]"
          >
            Digital prescriptions
          </h2>
          <p className="mt-1 text-[13px] text-[#4B615D]">
            Prescriptions issued by your specialists appear first for quick pharmacy and dosage
            reference.
          </p>
        </div>

        <p className="shrink-0 text-[13px] font-semibold text-[#0D6E63] tabular-nums">
          {prescriptions.length} issued
        </p>
      </div>

      {prescriptions.length === 0 ? (
        <div className="flex items-start gap-3 p-6 text-[15px] text-[#4B615D]">
          <FileCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0D6E63]" />
          <p className="max-w-[60ch]">
            No digital prescriptions issued yet. Medications and follow-up instructions written
            during your consultations will appear here automatically.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#D8E2DF]">
          {prescriptions.map((pr) => {
            const medList = parseMedications(pr.medications);
            const linkedAppt = pr.appointmentId
              ? appointmentsById[pr.appointmentId]
              : null;
            const issuedLabel =
              formatIssuedDate(pr.issuedAt) || linkedAppt?.appointmentDate || null;

            return (
              <li key={pr.id} className="space-y-4 p-6">
                {/* Clinical Metadata & Diagnosis */}
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                  <div className="space-y-1">
                    {linkedAppt?.doctorName && (
                      <p className="text-[13px] font-semibold text-[#0D6E63]">
                        {linkedAppt.doctorName}
                        {linkedAppt.specialty ? ` · ${linkedAppt.specialty}` : ""}
                      </p>
                    )}
                    <p className="text-[13px] font-medium text-[#4B615D]">
                      Clinical diagnosis
                    </p>
                    <p className="max-w-[65ch] whitespace-pre-line text-[15px] font-semibold text-[#102421]">
                      {pr.diagnosis}
                    </p>
                  </div>

                  <div className="shrink-0 text-[13px] text-[#4B615D] tabular-nums sm:text-right">
                    {issuedLabel && <p className="font-medium text-[#102421]">{issuedLabel}</p>}
                    {pr.appointmentId && <p>Appointment #{pr.appointmentId}</p>}
                  </div>
                </div>

                {/* Structured Medications & Dosage List */}
                <div className="rounded-xl bg-[#FAFBFB] ring-1 ring-inset ring-[#D8E2DF]">
                  <div className="flex items-center justify-between border-b border-[#D8E2DF] px-4 py-2.5">
                    <p className="text-[13px] font-semibold text-[#0D6E63] tabular-nums">
                      Prescribed medications ({medList.length})
                    </p>
                    <p className="hidden text-[13px] font-medium text-[#4B615D] sm:block">
                      Dosage and schedule
                    </p>
                  </div>

                  {medList.length === 0 ? (
                    <p className="px-4 py-3 text-[15px] text-[#4B615D]">
                      No medications listed.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#D8E2DF]">
                      {medList.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex flex-col justify-between gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-6"
                        >
                          <span className="text-[15px] font-semibold text-[#102421] tabular-nums">
                            {idx + 1}. {item.medication}
                          </span>
                          {item.dosage && (
                            <span className="text-[15px] text-[#4B615D] sm:text-right">
                              {item.dosage}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Follow-Up Notes */}
                {pr.notes && (
                  <p className="max-w-[65ch] whitespace-pre-line text-[13px] text-[#4B615D]">
                    <span className="font-semibold text-[#102421]">Follow-up notes: </span>
                    {pr.notes}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}