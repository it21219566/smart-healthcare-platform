"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { doctorService } from "@/services/doctorService";

const EMPTY_MEDICATION = { medication: "", dosage: "" };

export default function PrescriptionModal({
  appointment,
  doctorRecord,
  onClose,
  onIssued,
  notify,
}) {
  const [diagnosis, setDiagnosis] = useState("");
  const [medications, setMedications] = useState([{ ...EMPTY_MEDICATION }]);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Reset form whenever a different appointment is opened
  useEffect(() => {
    if (!appointment) return;
    setDiagnosis("");
    setMedications([{ ...EMPTY_MEDICATION }]);
    setNotes("");
  }, [appointment]);

  // Allow closing with Escape key when not submitting
  useEffect(() => {
    if (!appointment) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [appointment, submitting, onClose]);

  if (!appointment) return null;

  const updateMedicationRow = (index, field, value) => {
    setMedications((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const addMedicationRow = () => {
    setMedications((prev) => [...prev, { ...EMPTY_MEDICATION }]);
  };

  const removeMedicationRow = (index) => {
    setMedications((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== index) : prev
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!doctorRecord) {
      notify("Doctor profile not found.");
      return;
    }

    const cleanedMeds = medications
      .map((item) => ({
        medication: item.medication.trim(),
        dosage: item.dosage.trim(),
      }))
      .filter((item) => item.medication && item.dosage);

    if (cleanedMeds.length === 0) {
      notify("Please enter at least one medication and its dosage.");
      return;
    }

    setSubmitting(true);
    try {
      await doctorService.issuePrescription({
        appointmentId: appointment.id,
        patientId: appointment.patientId,
        doctorId: doctorRecord.id,
        diagnosis: diagnosis.trim(),
        medications: JSON.stringify(cleanedMeds),
        notes: notes.trim(),
      });

      notify(
        `Digital prescription issued for ${appointment.patientName} (Appt #${appointment.id}).`
      );
      if (onIssued) onIssued();
      onClose();
    } catch (err) {
      notify("Failed to issue prescription: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="prescription-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#102421]/50 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[#D8E2DF] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#D8E2DF] p-6">
          <div>
            <h3
              id="prescription-modal-title"
              className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]"
            >
              Issue digital prescription
            </h3>
            <p className="mt-1 text-[13px] text-[#4B615D] tabular-nums">
              {appointment.patientName} · Appt #{appointment.id} (Patient #
              {appointment.patientId}) · {appointment.appointmentDate} at{" "}
              {String(appointment.startTime || "").slice(0, 5)}
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close prescription dialog"
            className="rounded-lg p-1.5 text-[#4B615D] transition-[background-color,color] duration-150 ease-out hover:bg-[#EFF4F2] hover:text-[#102421] disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto p-6">
            {/* Clinical Diagnosis Textarea */}
            <div>
              <label
                htmlFor="modal-rx-diagnosis"
                className="mb-1.5 block text-[13px] font-semibold text-[#102421]"
              >
                Clinical diagnosis
              </label>
              <textarea
                id="modal-rx-diagnosis"
                rows={3}
                required
                placeholder="Enter clinical findings, primary diagnosis, and relevant assessment notes"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                className="w-full resize-y rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3.5 py-2.5 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Dynamic Medication + Dosage Rows */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[13px] font-semibold text-[#102421]">
                  Medications and dosage
                </label>
                <button
                  type="button"
                  onClick={addMedicationRow}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D6E63] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#0D6E63] transition-[background-color] duration-150 ease-out hover:bg-[#E6F3F1]"
                >
                  <Plus className="h-4 w-4" />
                  Add medication
                </button>
              </div>

              <div className="space-y-2.5">
                {medications.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#D8E2DF] bg-[#FAFBFB] p-3 sm:grid-cols-12 sm:items-start"
                  >
                    <div className="sm:col-span-5">
                      <label
                        htmlFor={`rx-med-name-${idx}`}
                        className="mb-1 block text-[13px] font-medium text-[#4B615D]"
                      >
                        Medication {idx + 1}
                      </label>
                      <input
                        id={`rx-med-name-${idx}`}
                        type="text"
                        required
                        placeholder="e.g. Atorvastatin 10mg"
                        value={row.medication}
                        onChange={(e) =>
                          updateMedicationRow(idx, "medication", e.target.value)
                        }
                        className="w-full rounded-lg border border-[#D8E2DF] bg-white px-3 py-2 text-[15px] text-[#102421] transition-[border-color] duration-150 ease-out focus:border-[#0D6E63] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-6">
                      <label
                        htmlFor={`rx-med-dosage-${idx}`}
                        className="mb-1 block text-[13px] font-medium text-[#4B615D]"
                      >
                        Dosage and schedule
                      </label>
                      <input
                        id={`rx-med-dosage-${idx}`}
                        type="text"
                        required
                        placeholder="e.g. 1 tablet nightly for 30 days"
                        value={row.dosage}
                        onChange={(e) =>
                          updateMedicationRow(idx, "dosage", e.target.value)
                        }
                        className="w-full rounded-lg border border-[#D8E2DF] bg-white px-3 py-2 text-[15px] text-[#102421] transition-[border-color] duration-150 ease-out focus:border-[#0D6E63] focus:outline-none"
                      />
                    </div>

                    <div className="flex justify-end sm:col-span-1 sm:pt-7">
                      <button
                        type="button"
                        disabled={medications.length === 1}
                        onClick={() => removeMedicationRow(idx)}
                        aria-label={`Remove medication ${idx + 1}`}
                        className="rounded-lg p-2 text-[#4B615D] transition-[background-color,color,opacity] duration-150 ease-out hover:bg-[#FFF1F2] hover:text-[#BE123C] disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Follow-Up Notes */}
            <div>
              <label
                htmlFor="modal-rx-notes"
                className="mb-1.5 block text-[13px] font-semibold text-[#102421]"
              >
                Follow-up instructions (optional)
              </label>
              <textarea
                id="modal-rx-notes"
                rows={2}
                placeholder="e.g. Repeat lipid profile in 4 weeks and return for review"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full resize-y rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3.5 py-2.5 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex flex-col-reverse justify-end gap-2.5 border-t border-[#D8E2DF] bg-[#FAFBFB] px-6 py-4 sm:flex-row">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-xl border border-[#D8E2DF] bg-white px-4 py-2.5 text-[15px] font-semibold text-[#102421] transition-[background-color,border-color] duration-150 ease-out hover:border-[#B8C9C4] hover:bg-[#EFF4F2] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#0D6E63] px-5 py-2.5 text-[15px] font-semibold text-white transition-[background-color,opacity] duration-150 ease-out hover:bg-[#0A584F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E63] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Issuing prescription..." : "Issue prescription"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}