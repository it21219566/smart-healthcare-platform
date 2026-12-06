"use client";

import { Video } from "lucide-react";

const STATUS_STYLES = {
  PENDING_PAYMENT: {
    badge: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
    dot: "bg-[#D97706]",
    label: "Pending payment",
  },
  CONFIRMED: {
    badge: "bg-[#E6F3F1] text-[#0D6E63] border-[#B2DFD9]",
    dot: "bg-[#0D6E63]",
    label: "Confirmed",
  },
  COMPLETED: {
    badge: "bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]",
    dot: "bg-[#0284C7]",
    label: "Completed",
  },
  CANCELLED: {
    badge: "bg-[#EFF4F2] text-[#4B615D] border-[#D8E2DF]",
    dot: "bg-[#6B7F7B]",
    label: "Cancelled",
  },
  REJECTED: {
    badge: "bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]",
    dot: "bg-[#EA580C]",
    label: "Rejected",
  },
  PAYMENT_FAILED: {
    badge: "bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]",
    dot: "bg-[#E11D48]",
    label: "Payment failed",
  },
};

export default function PatientAppointmentsList({ appointments = [], prescriptions = [] }) {
  return (
    <div className="space-y-6">
      {/* Appointments & Telemedicine Room */}
      <section className="rounded-2xl border border-[#D8E2DF] bg-white">
        <div className="flex flex-col gap-1 border-b border-[#D8E2DF] p-6 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]">
            Appointments and telemedicine room
          </h2>
          <p className="text-[13px] font-medium text-[#4B615D] tabular-nums">
            {appointments.length} scheduled
          </p>
        </div>

        {appointments.length === 0 ? (
          <div className="p-6 text-[15px] text-[#4B615D]">
            No appointments booked yet. Select a verified specialist to reserve a 10-minute video
            slot.
          </div>
        ) : (
          <ul className="divide-y divide-[#D8E2DF]">
            {appointments.map((apt) => {
              const style = STATUS_STYLES[apt.status] || {
                badge: "bg-[#EFF4F2] text-[#4B615D] border-[#D8E2DF]",
                dot: "bg-[#6B7F7B]",
                label: apt.status,
              };

              return (
                <li
                  key={apt.id}
                  className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[15px] font-semibold text-[#102421]">
                        {apt.doctorName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[13px] font-semibold ${style.badge}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                        {style.label}
                      </span>
                    </div>

                    <p className="text-[13px] font-medium text-[#4B615D] tabular-nums">
                      Appt #{apt.id} · {apt.appointmentDate} at{" "}
                      {String(apt.startTime || "").slice(0, 5)}
                      {apt.specialty ? ` · ${apt.specialty}` : ""}
                    </p>

                    <p className="max-w-[65ch] text-[15px] text-[#102421]">{apt.reason}</p>
                  </div>

                  <div className="shrink-0">
                    {apt.meetingLink && apt.status === "CONFIRMED" ? (
                      <a
                        href={apt.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl bg-[#0D6E63] px-4 py-2.5 text-[13px] font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-[#0A584F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E63] focus-visible:ring-offset-2"
                      >
                        <Video className="h-4 w-4" />
                        Join video session
                      </a>
                    ) : apt.status === "PENDING_PAYMENT" ? (
                      <span className="text-[13px] font-medium text-[#92400E]">
                        Payment pending
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Digital Prescriptions */}
      <section className="rounded-2xl border border-[#D8E2DF] bg-white">
        <div className="flex flex-col gap-1 border-b border-[#D8E2DF] p-6 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]">
            Digital prescriptions
          </h2>
          <p className="text-[13px] font-medium text-[#4B615D] tabular-nums">
            {prescriptions.length} issued
          </p>
        </div>

        {prescriptions.length === 0 ? (
          <div className="p-6 text-[15px] text-[#4B615D]">
            No digital prescriptions issued yet. Prescriptions written during your consultations
            appear here automatically.
          </div>
        ) : (
          <ul className="divide-y divide-[#D8E2DF]">
            {prescriptions.map((pr) => (
              <li key={pr.id} className="space-y-2 p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-[15px] font-semibold text-[#102421]">{pr.diagnosis}</p>
                  {pr.appointmentId && (
                    <span className="text-[13px] text-[#4B615D] tabular-nums">
                      Appointment #{pr.appointmentId}
                    </span>
                  )}
                </div>

                <div className="rounded-xl bg-[#FAFBFB] px-4 py-3 text-[15px] text-[#102421] ring-1 ring-inset ring-[#D8E2DF]">
                  <span className="font-semibold text-[#0D6E63]">Medications: </span>
                  {pr.medications}
                </div>

                {pr.notes && (
                  <p className="max-w-[65ch] text-[13px] text-[#4B615D]">
                    <span className="font-semibold text-[#102421]">Follow-up notes: </span>
                    {pr.notes}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}