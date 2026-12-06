"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { doctorService } from "@/services/doctorService";

function getMinutesDiff(startStr, endStr) {
  if (!startStr || !endStr) return 0;
  const [sh, sm] = startStr.split(":").map(Number);
  const [eh, em] = endStr.split(":").map(Number);
  return eh * 60 + em - (sh * 60 + sm);
}

function getLocalTodayStr() {
  return new Date().toLocaleDateString("en-CA");
}

export default function DoctorProfileAndSlots({
  user,
  doctorRecord,
  slots = [],
  onUpdated,
  notify,
}) {
  const todayStr = getLocalTodayStr();

  const [profile, setProfile] = useState({
    fullName: user?.fullName || "",
    email: "",
    specialty: "Cardiologist",
    qualification: "MBBS, MD",
    slmcRegNumber: "SLMC-44210",
    consultationFee: 2500,
  });

  const [slotForm, setSlotForm] = useState({
    availableDate: todayStr,
    startTime: "16:00",
    endTime: "16:30",
  });

  useEffect(() => {
    if (doctorRecord) setProfile(doctorRecord);
  }, [doctorRecord]);

  const durationMins = getMinutesDiff(slotForm.startTime, slotForm.endTime);
  const previewCount = durationMins >= 30 ? Math.floor(durationMins / 10) : 0;
  const isPastDate = !slotForm.availableDate || slotForm.availableDate < todayStr;

  const activeOpenSlots = slots.filter(
    (s) =>
      !s.booked &&
      !s.expired &&
      s.slotStatus !== "EXPIRED_UNBOOKED" &&
      s.availableDate >= todayStr
  );

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const saved = await doctorService.saveProfile(profile);
      notify(`Doctor profile updated (ID #${saved.id}).`);
      onUpdated();
    } catch (err) {
      notify("Error saving doctor profile: " + err.message);
    }
  };

  const handleAddSlot = async (e) => {
    e.preventDefault();
    if (!doctorRecord) {
      notify("Doctor profile not found!");
      return;
    }
    if (isPastDate) {
      notify("Cannot publish availability slots for a past date.");
      return;
    }
    if (durationMins < 30) {
      notify("Please select an availability window of at least 30 minutes.");
      return;
    }

    const toSqlTime = (t) => (t.length === 5 ? `${t}:00` : t);

    try {
      const created = await doctorService.addSlot(doctorRecord.id, {
        availableDate: slotForm.availableDate,
        startTime: toSqlTime(slotForm.startTime),
        endTime: toSqlTime(slotForm.endTime),
      });
      const count = Array.isArray(created) ? created.length : previewCount;
      notify(`${count} appointment slots (10 mins each) generated and published.`);
      onUpdated();
    } catch (err) {
      notify("Failed to publish slots: " + err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Doctor Credentials */}
      <section className="rounded-2xl border border-[#D8E2DF] bg-white p-6">
        <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-[#D8E2DF] pb-4">
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]">
            Doctor credentials
          </h2>
          {doctorRecord && (
            <span
              className={`text-[13px] font-semibold ${
                doctorRecord.verified ? "text-[#0D6E63]" : "text-[#B45309]"
              }`}
            >
              {doctorRecord.verified ? "SLMC verified" : "Pending admin verification"}
            </span>
          )}
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
              Full name
            </label>
            <input
              type="text"
              placeholder="Dr. Kasun Perera"
              required
              value={profile.fullName}
              onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
              className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
              Official email
            </label>
            <input
              type="email"
              placeholder="doctor@smarthealth.lk"
              required
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
              Specialty
            </label>
            <input
              type="text"
              placeholder="e.g. Cardiologist"
              required
              value={profile.specialty}
              onChange={(e) => setProfile({ ...profile, specialty: e.target.value })}
              className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
              Qualifications
            </label>
            <input
              type="text"
              placeholder="MBBS, MD"
              value={profile.qualification}
              onChange={(e) => setProfile({ ...profile, qualification: e.target.value })}
              className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
                SLMC registration
              </label>
              <input
                type="text"
                placeholder="SLMC-44210"
                value={profile.slmcRegNumber}
                onChange={(e) => setProfile({ ...profile, slmcRegNumber: e.target.value })}
                className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] tabular-nums transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
                Consultation fee (LKR)
              </label>
              <input
                type="number"
                min={0}
                value={profile.consultationFee}
                onChange={(e) =>
                  setProfile({ ...profile, consultationFee: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] tabular-nums transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="mt-1 w-full rounded-xl bg-[#0D6E63] px-4 py-2.5 text-[15px] font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-[#0A584F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E63] focus-visible:ring-offset-2"
          >
            Update doctor profile
          </button>
        </form>
      </section>

      {/* Publish Availability Window */}
      <section className="rounded-2xl border border-[#D8E2DF] bg-white p-6">
        <div className="mb-4 border-b border-[#D8E2DF] pb-4">
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]">
            Publish availability window
          </h2>
          <p className="mt-1 text-[13px] text-[#4B615D]">
            Choose at least 30 minutes. Sessions are automatically sliced into 10-minute slots.
          </p>
        </div>

        <form onSubmit={handleAddSlot} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#102421]">Date</label>
            <input
              type="date"
              min={todayStr}
              required
              value={slotForm.availableDate}
              onChange={(e) => setSlotForm({ ...slotForm, availableDate: e.target.value })}
              className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] tabular-nums transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
                Start time
              </label>
              <input
                type="time"
                required
                value={slotForm.startTime}
                onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] tabular-nums transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#102421]">
                End time
              </label>
              <input
                type="time"
                required
                value={slotForm.endTime}
                onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3 py-2 text-[15px] text-[#102421] tabular-nums transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#EFF4F2] px-3.5 py-2.5 text-[13px]">
            {isPastDate ? (
              <span className="font-medium text-[#BE123C]">
                Choose today ({todayStr}) or a future date.
              </span>
            ) : durationMins >= 30 ? (
              <span className="text-[#102421]">
                Generates <strong className="tabular-nums">{previewCount} slots</strong> of 10
                minutes each.
              </span>
            ) : (
              <span className="font-medium text-[#BE123C] tabular-nums">
                Window must be at least 30 minutes (currently {Math.max(0, durationMins)} mins).
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={durationMins < 30 || isPastDate}
            className="w-full rounded-xl border border-[#0D6E63] bg-white px-4 py-2.5 text-[15px] font-semibold text-[#0D6E63] transition-[background-color,color,opacity] duration-150 ease-out hover:bg-[#0D6E63] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E63] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Publish {previewCount > 0 ? `${previewCount} slots` : "slots"}
          </button>
        </form>

        {activeOpenSlots.length > 0 && (
          <div className="mt-5 border-t border-[#D8E2DF] pt-4">
            <p className="mb-2.5 text-[13px] font-semibold text-[#102421] tabular-nums">
              Open unbooked slots ({activeOpenSlots.length})
            </p>
            <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto">
              {activeOpenSlots.map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-2.5 py-1.5 text-[13px] text-[#102421] tabular-nums"
                >
                  <Clock className="h-3.5 w-3.5 text-[#0D6E63]" />
                  {s.availableDate} {String(s.startTime).slice(0, 5)}-
                  {String(s.endTime).slice(0, 5)}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}