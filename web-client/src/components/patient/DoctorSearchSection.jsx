"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Clock, Paperclip, Check, X } from "lucide-react";
import { doctorService } from "@/services/doctorService";
import { appointmentService } from "@/services/appointmentService";
import { patientService } from "@/services/patientService";
import { paymentService } from "@/services/paymentService";
import PaymentCheckoutModal from "./PaymentCheckoutModal";

function getLocalTodayStr() {
  return new Date().toLocaleDateString("en-CA");
}

function formatLkr(amount) {
  return `LKR ${Number(amount || 0).toLocaleString("en-LK")}`;
}

export default function DoctorSearchSection({ patientRecord, onBooked, notify }) {
  const [specialtyQuery, setSpecialtyQuery] = useState("");
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [reason, setReason] = useState("General Consultation & Checkup");
  const [symptoms, setSymptoms] = useState("");
  const [reportFiles, setReportFiles] = useState([]);
  const [reportDesc, setReportDesc] = useState("");
  const [fileInputKey, setFileInputKey] = useState(0);
  const [booking, setBooking] = useState(false);
  const [pendingBooking, setPendingBooking] = useState(null);

  useEffect(() => {
    handleSearch("");
  }, []);

  const handleSearch = async (spec) => {
    setLoadingDoctors(true);
    try {
      const list = await doctorService.searchVerified(spec);
      setDoctors(list || []);
    } catch (err) {
      notify("Error loading doctors: " + err.message);
    } finally {
      setLoadingDoctors(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    handleSearch(specialtyQuery);
  };

  const viewSlots = async (doc) => {
    setSelectedDoctor(doc);
    setSelectedSlot(null);
    setSymptoms("");
    setReportFiles([]);
    setReportDesc("");
    setFileInputKey((k) => k + 1);
    setLoadingSlots(true);

    try {
      const todayStr = getLocalTodayStr();
      const available = (await doctorService.getAvailableSlots(doc.id)) || [];
      const activeSlots = available.filter(
        (s) =>
          !s.booked &&
          !s.expired &&
          s.slotStatus !== "EXPIRED_UNBOOKED" &&
          s.availableDate >= todayStr
      );
      setSlots(activeSlots);
      setSelectedSlot(activeSlots[0] || null);
    } catch (err) {
      notify("Could not load slots: " + err.message);
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const slotsByDate = useMemo(() => {
    return slots.reduce((acc, slot) => {
      if (!acc[slot.availableDate]) acc[slot.availableDate] = [];
      acc[slot.availableDate].push(slot);
      return acc;
    }, {});
  }, [slots]);

  const handleBookSlot = async (e) => {
    e.preventDefault();

    if (!patientRecord) {
      notify("Please save your patient profile before booking a consultation.");
      return;
    }

    if (!selectedDoctor || !selectedSlot) {
      notify("Please select a specialist and an available time slot.");
      return;
    }

    const todayStr = getLocalTodayStr();
    if (
      selectedSlot.expired ||
      selectedSlot.slotStatus === "EXPIRED_UNBOOKED" ||
      selectedSlot.availableDate < todayStr
    ) {
      notify("This time slot has expired and cannot be booked.");
      viewSlots(selectedDoctor);
      return;
    }

    setBooking(true);
    try {
      const fee = selectedDoctor.consultationFee || 2500;

      // 1. Synchronously lock slot in doctor-service and create PENDING_PAYMENT appointment
      const booked = await appointmentService.book({
        patientId: patientRecord.id,
        patientName: patientRecord.fullName,
        patientEmail: patientRecord.email,
        patientPhone: patientRecord.phone,
        doctorId: selectedDoctor.id,
        doctorName: selectedDoctor.fullName,
        doctorEmail: selectedDoctor.email,
        specialty: selectedDoctor.specialty,
        slotId: selectedSlot.id,
        appointmentDate: selectedSlot.availableDate,
        startTime: selectedSlot.startTime,
        consultationFee: fee,
        reason,
        symptoms,
      });

      // 2. Upload any attached pre-consultation medical reports linked to appointmentId
      if (reportFiles.length > 0 && booked?.id) {
        await Promise.all(
          reportFiles.map((file) =>
            patientService.uploadReport(
              patientRecord.id,
              file,
              reportDesc || "Pre-Consultation Report",
              booked.id
            )
          )
        );
      }

      // 3. Initiate payment in payment-service and open Saga checkout dialog
      const initRes = await paymentService.initiate({
        appointmentId: booked.id,
        patientId: patientRecord.id,
        amount: fee,
        currency: "LKR",
      });

      const fileMsg =
        reportFiles.length > 0 ? ` (${reportFiles.length} report(s) attached)` : "";
      notify(
        `Slot locked for Appointment #${booked.id}${fileMsg}. Complete payment within 10 minutes to confirm.`
      );

      setReportFiles([]);
      setReportDesc("");
      setSymptoms("");
      setFileInputKey((k) => k + 1);
      setPendingBooking({ appointment: booked, payment: initRes.payment });
    } catch (err) {
      notify("Booking failed: " + err.message);
      if (selectedDoctor) viewSlots(selectedDoctor);
    } finally {
      setBooking(false);
    }
  };

  const handleModalDone = () => {
    setPendingBooking(null);
    if (selectedDoctor) {
      viewSlots(selectedDoctor);
    }
    onBooked();
  };

  const removeSelectedFile = (indexToRemove) => {
    setReportFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const consultationFee = selectedDoctor?.consultationFee || 2500;

  return (
    <section className="rounded-2xl border border-[#D8E2DF] bg-white">
      {/* Header & Specialty Filter */}
      <div className="flex flex-col gap-4 border-b border-[#D8E2DF] p-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]">
            Find verified specialists
          </h2>
          <p className="mt-1 max-w-[65ch] text-[15px] text-[#4B615D]">
            Select an SLMC-verified doctor to view open 10-minute video consultation slots.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 md:w-auto">
          <div className="relative flex-1 md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B615D]" />
            <input
              type="text"
              placeholder="Search specialty (e.g. Cardiologist)"
              value={specialtyQuery}
              onChange={(e) => setSpecialtyQuery(e.target.value)}
              className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] py-2 pl-9 pr-3 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg border border-[#D8E2DF] bg-white px-4 py-2 text-[15px] font-semibold text-[#102421] transition-[background-color,border-color] duration-150 ease-out hover:border-[#0D6E63] hover:bg-[#EFF4F2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E63]"
          >
            Search
          </button>
        </form>
      </div>

      {/* Main Split: Verified Specialist Directory + Consultation Intake */}
      <div className="grid grid-cols-1 divide-y divide-[#D8E2DF] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Left: Specialist List */}
        <div className="lg:col-span-7">
          {loadingDoctors ? (
            <div className="p-6 text-[15px] text-[#4B615D]">Loading verified specialists...</div>
          ) : doctors.length === 0 ? (
            <div className="p-6 text-[15px] text-[#4B615D]">
              No verified doctors matched your search. Clear the filter to view all specialists.
            </div>
          ) : (
            <ul className="divide-y divide-[#D8E2DF]">
              {doctors.map((doc) => {
                const isSelected = selectedDoctor?.id === doc.id;
                return (
                  <li key={doc.id}>
                    <button
                      type="button"
                      onClick={() => viewSlots(doc)}
                      className={`flex w-full flex-col gap-3 p-5 text-left transition-[background-color] duration-150 ease-out sm:flex-row sm:items-center sm:justify-between ${
                        isSelected ? "bg-[#E6F3F1]/70" : "hover:bg-[#F6F8F7]"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[15px] font-semibold text-[#102421]">
                            {doc.fullName}
                          </span>
                          {isSelected && (
                            <span className="text-[13px] font-semibold text-[#0D6E63]">
                              Selected
                            </span>
                          )}
                        </div>
                        <p className="text-[15px] font-medium text-[#0D6E63]">{doc.specialty}</p>
                        <p className="text-[13px] text-[#4B615D] tabular-nums">
                          {doc.qualification} · SLMC {doc.slmcRegNumber}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                        <p className="text-[15px] font-semibold text-[#102421] tabular-nums">
                          {formatLkr(doc.consultationFee)}
                        </p>
                        <span className="text-[13px] font-semibold text-[#0D6E63]">
                          {isSelected ? "Viewing slots" : "Select time slot"}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right: Sticky Consultation Intake */}
        <div className="bg-[#FAFBFB] p-6 lg:col-span-5">
          {!selectedDoctor ? (
            <div className="flex h-full min-h-[260px] flex-col justify-center">
              <h3 className="text-[15px] font-semibold text-[#102421]">Consultation intake</h3>
              <p className="mt-1.5 max-w-[42ch] text-[15px] text-[#4B615D]">
                Choose a specialist from the directory to review open 10-minute slots, describe your
                symptoms, and attach prior lab reports before payment.
              </p>
            </div>
          ) : (
            <form onSubmit={handleBookSlot} className="space-y-5">
              <div className="border-b border-[#D8E2DF] pb-4">
                <h3 className="text-[15px] font-semibold text-[#102421]">
                  {selectedDoctor.fullName}
                </h3>
                <p className="mt-0.5 text-[13px] text-[#4B615D] tabular-nums">
                  {selectedDoctor.specialty} · Consultation fee {formatLkr(consultationFee)}
                </p>
              </div>

              {/* 10-Minute Slot Radio Selection */}
              <fieldset className="space-y-3">
                <legend className="text-[13px] font-semibold text-[#102421]">
                  Available time slots
                </legend>

                {loadingSlots ? (
                  <p className="text-[13px] text-[#4B615D]">Checking open slots...</p>
                ) : slots.length === 0 ? (
                  <p className="text-[13px] text-[#4B615D]">
                    No upcoming unbooked slots are currently open for this specialist.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {Object.entries(slotsByDate).map(([date, daySlots]) => (
                      <div key={date} className="space-y-2">
                        <p className="text-[13px] font-medium text-[#4B615D] tabular-nums">
                          {date}
                        </p>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                          {daySlots.map((slot) => {
                            const checked = selectedSlot?.id === slot.id;
                            const label = `${String(slot.startTime).slice(0, 5)}-${String(
                              slot.endTime
                            ).slice(0, 5)}`;

                            return (
                              <label
                                key={slot.id}
                                className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-[13px] font-semibold tabular-nums transition-[background-color,border-color,color] duration-150 ease-out ${
                                  checked
                                    ? "border-[#0D6E63] bg-[#0D6E63] text-white"
                                    : "border-[#D8E2DF] bg-white text-[#102421] hover:border-[#0D6E63] hover:bg-[#EFF4F2]"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="consultation-slot"
                                  value={slot.id}
                                  checked={checked}
                                  onChange={() => setSelectedSlot(slot)}
                                  className="sr-only"
                                />
                                <span className="inline-flex items-center gap-1.5">
                                  <Clock className="h-3.5 w-3.5" />
                                  {label}
                                </span>
                                {checked && <Check className="h-3.5 w-3.5" />}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </fieldset>

              {/* Brief Reason & Symptoms */}
              <div className="space-y-3 border-t border-[#D8E2DF] pt-4">
                <div>
                  <label
                    htmlFor="booking-reason"
                    className="mb-1 block text-[13px] font-semibold text-[#102421]"
                  >
                    Brief reason for visit
                  </label>
                  <input
                    id="booking-reason"
                    type="text"
                    required
                    placeholder="e.g. Chest discomfort follow-up"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full rounded-lg border border-[#D8E2DF] bg-white px-3 py-2 text-[15px] text-[#102421] transition-[border-color] duration-150 ease-out focus:border-[#0D6E63] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-symptoms"
                    className="mb-1 block text-[13px] font-semibold text-[#102421]"
                  >
                    Symptoms and medical context (optional)
                  </label>
                  <textarea
                    id="booking-symptoms"
                    rows={3}
                    placeholder="Onset, duration, severity, or current medications"
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    className="w-full resize-y rounded-lg border border-[#D8E2DF] bg-white px-3 py-2 text-[15px] text-[#102421] transition-[border-color] duration-150 ease-out focus:border-[#0D6E63] focus:outline-none"
                  />
                </div>
              </div>

              {/* Pre-Consultation Medical Reports */}
              <div className="space-y-2.5 border-t border-[#D8E2DF] pt-4">
                <label
                  htmlFor="booking-reports"
                  className="flex items-center gap-1.5 text-[13px] font-semibold text-[#102421]"
                >
                  <Paperclip className="h-4 w-4 text-[#0D6E63]" />
                  Attach medical reports for doctor (optional)
                </label>

                <input
                  id="booking-reports"
                  key={fileInputKey}
                  type="file"
                  multiple
                  onChange={(e) => setReportFiles(Array.from(e.target.files || []))}
                  className="block w-full text-[13px] text-[#4B615D] file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-[#D8E2DF] file:bg-white file:px-3 file:py-1.5 file:text-[13px] file:font-semibold file:text-[#102421] hover:file:bg-[#EFF4F2]"
                />

                {reportFiles.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <input
                      type="text"
                      placeholder="Report description (e.g. ECG, Blood Test, X-Ray)"
                      value={reportDesc}
                      onChange={(e) => setReportDesc(e.target.value)}
                      className="w-full rounded-lg border border-[#D8E2DF] bg-white px-3 py-2 text-[13px] text-[#102421] transition-[border-color] duration-150 ease-out focus:border-[#0D6E63] focus:outline-none"
                    />
                    <ul className="space-y-1">
                      {reportFiles.map((file, idx) => (
                        <li
                          key={`${file.name}-${idx}`}
                          className="flex items-center justify-between rounded-lg bg-[#EFF4F2] px-3 py-1.5 text-[13px] text-[#102421]"
                        >
                          <span className="truncate pr-2">{file.name}</span>
                          <button
                            type="button"
                            onClick={() => removeSelectedFile(idx)}
                            aria-label={`Remove ${file.name}`}
                            className="text-[#4B615D] hover:text-[#BE123C]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Single Primary CTA */}
              <div className="border-t border-[#D8E2DF] pt-4">
                <button
                  type="submit"
                  disabled={booking || !selectedSlot}
                  className="w-full rounded-xl bg-[#0D6E63] px-4 py-3 text-[15px] font-semibold text-white tabular-nums transition-[background-color,opacity] duration-150 ease-out hover:bg-[#0A584F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E63] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {booking
                    ? "Locking slot and preparing payment..."
                    : selectedSlot
                    ? `Reserve slot and pay ${formatLkr(consultationFee)}`
                    : "Select an open time slot"}
                </button>
                <p className="mt-2 text-[13px] text-[#4B615D]">
                  Your slot is held for 10 minutes while you complete checkout.
                </p>
              </div>
            </form>
          )}
        </div>
      </div>

      <PaymentCheckoutModal
        pendingBooking={pendingBooking}
        notify={notify}
        onClose={handleModalDone}
        onFinished={handleModalDone}
      />
    </section>
  );
}