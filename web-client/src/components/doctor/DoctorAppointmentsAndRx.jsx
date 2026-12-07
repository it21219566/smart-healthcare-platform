"use client";

import { useState } from "react";
import { Video, FileText } from "lucide-react";
import { patientService } from "@/services/patientService";
import { appointmentService } from "@/services/appointmentService";
import PrescriptionModal from "./PrescriptionModal";

const STATUS_STYLES = {
  PENDING_PAYMENT: {
    badge: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
    dot: "bg-[#D97706]",
    label: "Pending payment",
  },
  BOOKED: {
    badge: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
    dot: "bg-[#D97706]",
    label: "Booked",
  },
  PENDING: {
    badge: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
    dot: "bg-[#D97706]",
    label: "Pending",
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

export default function DoctorAppointmentsAndRx({
  doctorRecord,
  appointments = [],
  reportsByAppointment = {},
  onStatusChanged,
  notify,
}) {
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [prescribingAppointment, setPrescribingAppointment] = useState(null);

  const handleStatusUpdate = async (aptId, status) => {
    try {
      await appointmentService.updateStatus(aptId, status);
      notify(`Appointment #${aptId} marked as ${status}. Notification queued via ActiveMQ.`);
      onStatusChanged();
    } catch (err) {
      notify("Error updating status: " + err.message);
    }
  };

  const counts = {
    ALL: appointments.length,
    CONFIRMED: appointments.filter((a) => a.status === "CONFIRMED").length,
    PENDING_PAYMENT: appointments.filter(
      (a) => a.status === "PENDING_PAYMENT" || a.status === "BOOKED" || a.status === "PENDING"
    ).length,
    COMPLETED: appointments.filter((a) => a.status === "COMPLETED").length,
    PAYMENT_FAILED: appointments.filter((a) => a.status === "PAYMENT_FAILED").length,
    CANCELLED: appointments.filter(
      (a) => a.status === "CANCELLED" || a.status === "REJECTED"
    ).length,
  };

  const visibleAppointments =
    statusFilter === "ALL"
      ? appointments
      : appointments.filter((a) => {
          if (statusFilter === "PENDING_PAYMENT") {
            return (
              a.status === "PENDING_PAYMENT" || a.status === "BOOKED" || a.status === "PENDING"
            );
          }
          if (statusFilter === "CANCELLED") {
            return a.status === "CANCELLED" || a.status === "REJECTED";
          }
          return a.status === statusFilter;
        });

  const filterTabs = [
    { key: "ALL", label: `All (${counts.ALL})` },
    { key: "CONFIRMED", label: `Confirmed (${counts.CONFIRMED})` },
    { key: "PENDING_PAYMENT", label: `Pending (${counts.PENDING_PAYMENT})` },
    { key: "COMPLETED", label: `Completed (${counts.COMPLETED})` },
    { key: "PAYMENT_FAILED", label: `Failed (${counts.PAYMENT_FAILED})` },
    { key: "CANCELLED", label: `Cancelled (${counts.CANCELLED})` },
  ];

  return (
    <>
      <section className="rounded-2xl border border-[#D8E2DF] bg-white">
        <div className="flex flex-col gap-4 border-b border-[#D8E2DF] p-6">
          <div>
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]">
              Scheduled telemedicine appointments
            </h2>
            <p className="mt-1 text-[13px] text-[#4B615D]">
              Review patient symptoms and attached lab reports before launching a consultation or
              issuing a prescription.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter appointments by status"
            className="inline-flex flex-wrap gap-1 rounded-xl border border-[#D8E2DF] bg-[#EFF4F2] p-1"
          >
            {filterTabs.map((tab) => {
              const selected = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`rounded-lg px-3 py-1.5 text-[13px] font-semibold tabular-nums transition-[background-color,color] duration-150 ease-out ${
                    selected
                      ? "bg-white text-[#102421] shadow-sm"
                      : "text-[#4B615D] hover:text-[#102421]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {visibleAppointments.length === 0 ? (
          <div className="p-6 text-[15px] text-[#4B615D]">
            No appointments match the selected status.
          </div>
        ) : (
          <ul className="divide-y divide-[#D8E2DF]">
            {visibleAppointments.map((apt) => {
              const style = STATUS_STYLES[apt.status] || {
                badge: "bg-[#EFF4F2] text-[#4B615D] border-[#D8E2DF]",
                dot: "bg-[#6B7F7B]",
                label: apt.status,
              };
              const isFinalized =
                apt.status === "CANCELLED" ||
                apt.status === "COMPLETED" ||
                apt.status === "PAYMENT_FAILED" ||
                apt.status === "REJECTED";
              const canConsult = apt.status === "CONFIRMED";
              const canPrescribe = apt.status === "CONFIRMED" || apt.status === "COMPLETED";
              const attachedReports = reportsByAppointment[apt.id] || [];

              return (
                <li
                  key={apt.id}
                  className="flex flex-col justify-between gap-4 p-6 lg:flex-row lg:items-start"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[15px] font-semibold text-[#102421] tabular-nums">
                        {apt.patientName} · Appt #{apt.id} (Patient #{apt.patientId})
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[13px] font-semibold ${style.badge}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                        {style.label}
                      </span>
                    </div>

                    <p className="text-[13px] font-medium text-[#4B615D] tabular-nums">
                      {apt.appointmentDate} at {String(apt.startTime || "").slice(0, 5)}
                    </p>

                    <p className="max-w-[65ch] text-[15px] text-[#102421]">
                      <span className="font-semibold">Reason: </span>
                      {apt.reason}
                    </p>

                    {apt.symptoms && (
                      <div className="max-w-[65ch] rounded-xl bg-[#FAFBFB] px-3.5 py-2.5 text-[15px] text-[#102421] ring-1 ring-inset ring-[#D8E2DF]">
                        <span className="font-semibold text-[#0D6E63]">Symptoms: </span>
                        {apt.symptoms}
                      </div>
                    )}

                    {/* Attached Patient Medical Reports */}
                    <div className="pt-1">
                      {attachedReports.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#4B615D]">
                            <FileText className="h-4 w-4 text-[#0D6E63]" />
                            Medical reports:
                          </span>
                          {attachedReports.map((rep) => (
                            <a
                              key={rep.id}
                              href={patientService.getReportDownloadUrl(rep.id)}
                              target="_blank"
                              rel="noreferrer"
                              title={rep.description}
                              className="inline-flex items-center rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-2.5 py-1 text-[13px] font-semibold text-[#0D6E63] transition-[background-color,border-color] duration-150 ease-out hover:border-[#0D6E63] hover:bg-[#E6F3F1]"
                            >
                              {rep.reportName}
                            </a>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[13px] text-[#4B615D]">No medical reports attached.</p>
                      )}
                    </div>
                  </div>

                  {/* Consultation Actions */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {canConsult && apt.meetingLink ? (
                      <a
                        href={apt.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D6E63] px-3.5 py-2 text-[13px] font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-[#0A584F]"
                      >
                        <Video className="h-4 w-4" />
                        Join video call
                      </a>
                    ) : apt.status === "PENDING_PAYMENT" ? (
                      <span className="text-[13px] font-medium text-[#92400E]">
                        Awaiting patient payment
                      </span>
                    ) : null}

                    {canPrescribe && (
                      <button
                        type="button"
                        onClick={() => setPrescribingAppointment(apt)}
                        className="rounded-xl border border-[#0D6E63] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0D6E63] transition-[background-color,color] duration-150 ease-out hover:bg-[#E6F3F1]"
                      >
                        Prescribe
                      </button>
                    )}

                    {!isFinalized && (
                      <>
                        {apt.status !== "PENDING_PAYMENT" && (
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(apt.id, "COMPLETED")}
                            className="rounded-xl border border-[#D8E2DF] bg-white px-3 py-2 text-[13px] font-semibold text-[#102421] transition-[background-color,border-color] duration-150 ease-out hover:border-[#0284C7] hover:bg-[#F0F9FF] hover:text-[#0369A1]"
                          >
                            Complete
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate(apt.id, "CANCELLED")}
                          className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3 py-2 text-[13px] font-semibold text-[#BE123C] transition-[background-color,border-color] duration-150 ease-out hover:border-[#FDA4AF] hover:bg-[#FFE4E6]"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <PrescriptionModal
        appointment={prescribingAppointment}
        doctorRecord={doctorRecord}
        onClose={() => setPrescribingAppointment(null)}
        onIssued={onStatusChanged}
        notify={notify}
      />
    </>
  );
}