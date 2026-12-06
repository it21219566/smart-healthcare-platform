"use client";

import { useEffect, useState } from "react";
import { patientService } from "@/services/patientService";

export default function PatientProfileForm({ user, initialProfile, onSaved, notify }) {
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({
    fullName: user?.fullName || "",
    email: "",
    phone: "+94771234567",
    dateOfBirth: "1999-05-14",
    bloodGroup: "O+",
    allergies: "None",
    medicalHistory: "No chronic conditions",
  });

  useEffect(() => {
    if (initialProfile) setProfile(initialProfile);
  }, [initialProfile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await patientService.saveProfile(profile);
      notify(`Patient profile saved (Patient ID #${saved.id}).`);
      onSaved(saved);
    } catch (err) {
      notify("Error saving profile: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[#D8E2DF] bg-white p-6">
      <div className="mb-4 border-b border-[#D8E2DF] pb-4">
        <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]">
          Patient profile
        </h2>
        <p className="mt-1 text-[13px] text-[#4B615D]">
          Shared with specialists when you reserve a consultation slot.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label
            htmlFor="patient-full-name"
            className="mb-1 block text-[13px] font-semibold text-[#102421]"
          >
            Full name
          </label>
          <input
            id="patient-full-name"
            type="text"
            placeholder="Nimal Silva"
            required
            value={profile.fullName}
            onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
            className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="patient-email"
            className="mb-1 block text-[13px] font-semibold text-[#102421]"
          >
            Notification email
          </label>
          <input
            id="patient-email"
            type="email"
            placeholder="name@example.com"
            required
            value={profile.email}
            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
            className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="patient-phone"
              className="mb-1 block text-[13px] font-semibold text-[#102421]"
            >
              Phone number
            </label>
            <input
              id="patient-phone"
              type="text"
              placeholder="+94771234567"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] tabular-nums transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="patient-dob"
              className="mb-1 block text-[13px] font-semibold text-[#102421]"
            >
              Date of birth
            </label>
            <input
              id="patient-dob"
              type="date"
              value={profile.dateOfBirth || ""}
              onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })}
              className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] tabular-nums transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="patient-blood-group"
            className="mb-1 block text-[13px] font-semibold text-[#102421]"
          >
            Blood group
          </label>
          <input
            id="patient-blood-group"
            type="text"
            placeholder="e.g. O+"
            value={profile.bloodGroup}
            onChange={(e) => setProfile({ ...profile, bloodGroup: e.target.value })}
            className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="patient-allergies"
            className="mb-1 block text-[13px] font-semibold text-[#102421]"
          >
            Known allergies
          </label>
          <input
            id="patient-allergies"
            type="text"
            placeholder="Penicillin, peanuts, or None"
            value={profile.allergies}
            onChange={(e) => setProfile({ ...profile, allergies: e.target.value })}
            className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="patient-history"
            className="mb-1 block text-[13px] font-semibold text-[#102421]"
          >
            Medical history
          </label>
          <textarea
            id="patient-history"
            placeholder="Chronic conditions, past surgeries, or ongoing medications"
            rows={3}
            value={profile.medicalHistory}
            onChange={(e) => setProfile({ ...profile, medicalHistory: e.target.value })}
            className="w-full resize-y rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="mt-1 w-full rounded-xl bg-[#0D6E63] px-4 py-2.5 text-[15px] font-semibold text-white transition-[background-color,opacity] duration-150 ease-out hover:bg-[#0A584F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E63] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving profile..." : "Save patient profile"}
        </button>
      </form>
    </section>
  );
}