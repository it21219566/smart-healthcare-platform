"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { authService } from "@/services/authService";
import { doctorService } from "@/services/doctorService";

function formatLkr(amount) {
  return `LKR ${Number(amount || 0).toLocaleString("en-LK")}`;
}

export default function AdminWorkspace({ notify }) {
  const [doctors, setDoctors] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [docForm, setDocForm] = useState({
    fullName: "",
    email: "",
    password: "",
    specialty: "Cardiologist",
    qualification: "MBBS, MD",
    slmcRegNumber: "",
    consultationFee: 2500,
  });

  useEffect(() => {
    loadDoctors();
  }, []);

  const loadDoctors = async () => {
    try {
      const list = await doctorService.getAllDoctors();
      setDoctors(list || []);
    } catch (err) {
      notify("Error fetching doctors: " + err.message);
    }
  };

  // Coordinates onboarding across auth-service and doctor-service
  const handleAddDoctor = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // Step 1: Create DOCTOR login credentials in auth-service (passwordChangeRequired = true)
      const authCreated = await authService.adminCreateDoctorAuth({
        fullName: docForm.fullName,
        email: docForm.email,
        password: docForm.password,
      });

      // Step 2: Create verified Doctor profile in doctor-service linked to authCreated.userId
      await doctorService.adminCreateDoctorProfile({
        userId: authCreated.userId,
        fullName: docForm.fullName,
        email: docForm.email,
        specialty: docForm.specialty,
        qualification: docForm.qualification,
        slmcRegNumber: docForm.slmcRegNumber,
        consultationFee: Number(docForm.consultationFee),
      });

      notify(
        `Doctor ${docForm.fullName} onboarded. Account and profile created (password rotation required on first login).`
      );
      setDocForm({
        fullName: "",
        email: "",
        password: "",
        specialty: "Cardiologist",
        qualification: "MBBS, MD",
        slmcRegNumber: "",
        consultationFee: 2500,
      });
      loadDoctors();
    } catch (err) {
      notify("Failed to onboard doctor: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const approveDoctor = async (docId) => {
    try {
      await doctorService.verifyDoctor(docId);
      notify(`Doctor #${docId} verified.`);
      loadDoctors();
    } catch (err) {
      notify("Verification failed: " + err.message);
    }
  };

  const verifiedCount = doctors.filter((d) => d.verified).length;
  const pendingCount = doctors.length - verifiedCount;

  return (
    <div className="space-y-6">
      {/* Admin Registry Heading */}
      <div className="border-b border-[#D8E2DF] pb-4">
        <h1 className="font-display text-[32px] font-semibold leading-tight tracking-[-0.03em] text-[#102421]">
          Admin specialist registry
        </h1>
        <p className="mt-1 max-w-[65ch] text-[15px] text-[#4B615D]">
          Onboard new doctors with temporary credentials and verify SLMC registrations before they
          appear to patients.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Onboard New Doctor */}
        <section className="rounded-2xl border border-[#D8E2DF] bg-white p-6 lg:col-span-4">
          <div className="mb-4 border-b border-[#D8E2DF] pb-4">
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]">
              Onboard new doctor
            </h2>
            <p className="mt-1 text-[13px] text-[#4B615D]">
              Creates both the login account and verified clinical profile.
            </p>
          </div>

          <form onSubmit={handleAddDoctor} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
                Doctor full name
              </label>
              <input
                type="text"
                required
                placeholder="Dr. Kasun Perera"
                value={docForm.fullName}
                onChange={(e) => setDocForm({ ...docForm, fullName: e.target.value })}
                className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
                Login email
              </label>
              <input
                type="email"
                required
                placeholder="kasun@hospital.lk"
                value={docForm.email}
                onChange={(e) => setDocForm({ ...docForm, email: e.target.value })}
                className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
                Temporary password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="One-time password"
                value={docForm.password}
                onChange={(e) => setDocForm({ ...docForm, password: e.target.value })}
                className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
                Specialty
              </label>
              <input
                type="text"
                required
                placeholder="Cardiologist, Dermatologist, Pediatrician"
                value={docForm.specialty}
                onChange={(e) => setDocForm({ ...docForm, specialty: e.target.value })}
                className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
                Qualifications
              </label>
              <input
                type="text"
                required
                placeholder="MBBS, MD (Colombo)"
                value={docForm.qualification}
                onChange={(e) => setDocForm({ ...docForm, qualification: e.target.value })}
                className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
                  SLMC reg no
                </label>
                <input
                  type="text"
                  required
                  placeholder="SLMC-44210"
                  value={docForm.slmcRegNumber}
                  onChange={(e) => setDocForm({ ...docForm, slmcRegNumber: e.target.value })}
                  className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] tabular-nums transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
                  Fee (LKR)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={docForm.consultationFee}
                  onChange={(e) => setDocForm({ ...docForm, consultationFee: e.target.value })}
                  className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] tabular-nums transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 w-full rounded-xl bg-[#0D6E63] px-4 py-2.5 text-[15px] font-semibold text-white transition-[background-color,opacity] duration-150 ease-out hover:bg-[#0A584F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E63] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Creating account and profile..." : "Create doctor account"}
            </button>
          </form>
        </section>

        {/* Right: Registered Doctors Directory */}
        <section className="rounded-2xl border border-[#D8E2DF] bg-white lg:col-span-8">
          <div className="flex flex-col gap-2 border-b border-[#D8E2DF] p-6 sm:flex-row sm:items-baseline sm:justify-between">
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]">
              Registered doctors directory
            </h2>
            <p className="text-[13px] font-medium text-[#4B615D] tabular-nums">
              {doctors.length} total · {verifiedCount} verified · {pendingCount} pending
            </p>
          </div>

          {doctors.length === 0 ? (
            <div className="p-6 text-[15px] text-[#4B615D]">
              No doctors registered yet. Use the onboarding form to add the first specialist.
            </div>
          ) : (
            <ul className="divide-y divide-[#D8E2DF]">
              {doctors.map((doc) => (
                <li
                  key={doc.id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <p className="text-[15px] font-semibold text-[#102421]">{doc.fullName}</p>
                    <p className="text-[15px] font-medium text-[#0D6E63]">
                      {doc.specialty} · {doc.qualification}
                    </p>
                    <p className="text-[13px] text-[#4B615D] tabular-nums">
                      {doc.email} · SLMC {doc.slmcRegNumber} · {formatLkr(doc.consultationFee)}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {doc.verified ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B2DFD9] bg-[#E6F3F1] px-3 py-1 text-[13px] font-semibold text-[#0D6E63]">
                        <CheckCircle2 className="h-4 w-4" />
                        Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => approveDoctor(doc.id)}
                        className="rounded-xl bg-[#0D6E63] px-4 py-2 text-[13px] font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-[#0A584F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E63] focus-visible:ring-offset-2"
                      >
                        Verify SLMC
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}