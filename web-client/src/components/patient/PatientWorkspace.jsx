"use client";

import { useEffect, useState } from "react";
import { patientService } from "@/services/patientService";
import { doctorService } from "@/services/doctorService";
import { appointmentService } from "@/services/appointmentService";
import PatientProfileForm from "./PatientProfileForm";
import MedicalReportsCard from "./MedicalReportsCard";
import PatientPrescriptionsCard from "./PatientPrescriptionsCard";
import DoctorSearchSection from "./DoctorSearchSection";
import PatientAppointmentsList from "./PatientAppointmentsList";

export default function PatientWorkspace({ user, notify }) {
  const [patientRecord, setPatientRecord] = useState(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [reports, setReports] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [activeTab, setActiveTab] = useState("book");

  useEffect(() => {
    loadPatientData();
  }, []);

  const loadPatientData = async () => {
    try {
      const p = await patientService.getProfile(user.userId);
      setPatientRecord(p);
      await refreshPatientExtras(p.id);
    } catch (_) {
      // Profile not created yet
    } finally {
      setProfileLoaded(true);
    }
  };

  const refreshPatientExtras = async (patientId) => {
    try {
      const [appts, reps, presc] = await Promise.all([
        appointmentService.getByPatient(patientId),
        patientService.getReports(patientId),
        doctorService.getPatientPrescriptions(patientId),
      ]);
      setAppointments(appts || []);
      setReports(reps || []);
      setPrescriptions(presc || []);
    } catch (_) {}
  };

  const tabs = [
    { id: "book", label: "Book consultation" },
    {
      id: "appointments",
      label: `Appointments (${appointments.length})`,
    },
    {
      id: "profile",
      label: `Prescriptions, reports & profile (${prescriptions.length + reports.length})`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Workspace Header & Tab Navigation */}
      <div className="flex flex-col gap-4 border-b border-[#D8E2DF] pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-[32px] font-semibold leading-tight tracking-[-0.03em] text-[#102421]">
            Patient portal
          </h1>
          <p className="mt-1 max-w-[65ch] text-[15px] text-[#4B615D]">
            Book verified specialist consultations, track upcoming video visits, and access digital
            prescriptions and medical records.
          </p>
        </div>

        <nav
          role="tablist"
          aria-label="Patient workspace sections"
          className="grid w-full grid-cols-1 gap-1 rounded-xl border border-[#D8E2DF] bg-[#EFF4F2] p-1 sm:inline-flex sm:w-auto"
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3.5 py-2 text-[13px] font-semibold tabular-nums transition-[background-color,color] duration-150 ease-out ${
                  selected
                    ? "bg-white text-[#102421] shadow-sm"
                    : "text-[#4B615D] hover:text-[#102421]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Inline Profile Prompt for First-Time Patients */}
      {profileLoaded && !patientRecord && activeTab !== "profile" && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-[15px] text-[#92400E]">
            Complete your patient profile once so specialists receive your contact details and
            attached reports when you book.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className="shrink-0 rounded-lg bg-[#0D6E63] px-4 py-2 text-[13px] font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-[#0A584F]"
          >
            Complete profile
          </button>
        </div>
      )}

      {/* Active Workspace Panel */}
      {activeTab === "book" && (
        <DoctorSearchSection
          patientRecord={patientRecord}
          onBooked={() => {
            if (patientRecord?.id) refreshPatientExtras(patientRecord.id);
          }}
          notify={notify}
        />
      )}

      {activeTab === "appointments" && (
        <PatientAppointmentsList
          appointments={appointments}
          prescriptions={prescriptions}
          onViewPrescriptions={() => setActiveTab("profile")}
        />
      )}

      {activeTab === "profile" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Primary Clinical Records Column: Prescriptions First, Reports Below */}
          <div className="space-y-6 lg:col-span-7">
            <PatientPrescriptionsCard
              prescriptions={prescriptions}
              appointments={appointments}
            />
            <MedicalReportsCard
              patientRecord={patientRecord}
              reports={reports}
              onUploaded={() => {
                if (patientRecord?.id) refreshPatientExtras(patientRecord.id);
              }}
              notify={notify}
            />
          </div>

          {/* Patient Profile Column */}
          <div className="lg:col-span-5">
            <PatientProfileForm
              user={user}
              initialProfile={patientRecord}
              onSaved={(saved) => {
                setPatientRecord(saved);
                refreshPatientExtras(saved.id);
              }}
              notify={notify}
            />
          </div>
        </div>
      )}
    </div>
  );
}