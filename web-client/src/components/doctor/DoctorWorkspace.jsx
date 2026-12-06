"use client";

import { useEffect, useState } from "react";
import { doctorService } from "@/services/doctorService";
import { appointmentService } from "@/services/appointmentService";
import { patientService } from "@/services/patientService";
import DoctorProfileAndSlots from "./DoctorProfileAndSlots";
import DoctorAppointmentsAndRx from "./DoctorAppointmentsAndRx";

export default function DoctorWorkspace({ user, notify }) {
  const [doctorRecord, setDoctorRecord] = useState(null);
  const [slots, setSlots] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [reportsByAppointment, setReportsByAppointment] = useState({});

  useEffect(() => {
    loadDoctorData();
  }, []);

  const loadDoctorData = async () => {
    try {
      const allDocs = await doctorService.getAllDoctors();
      const mine = (allDocs || []).find((d) => d.userId === user.userId);
      if (mine) {
        setDoctorRecord(mine);
        const [mySlots, myAppts] = await Promise.all([
          doctorService.getAvailableSlots(mine.id),
          appointmentService.getByDoctor(mine.id),
        ]);
        const apptList = myAppts || [];
        setSlots(mySlots || []);
        setAppointments(apptList);

        // Fetch medical reports attached to each appointment
        const reportEntries = await Promise.all(
          apptList.map(async (apt) => {
            try {
              const reps = await patientService.getReportsByAppointment(apt.id);
              return [apt.id, reps || []];
            } catch (_) {
              return [apt.id, []];
            }
          })
        );
        setReportsByAppointment(Object.fromEntries(reportEntries));
      }
    } catch (_) {}
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D8E2DF] pb-4">
        <h1 className="font-display text-[32px] font-semibold leading-tight tracking-[-0.03em] text-[#102421]">
          Doctor console
        </h1>
        <p className="mt-1 max-w-[65ch] text-[15px] text-[#4B615D]">
          Manage your SLMC credentials, publish 10-minute consultation windows, review patient
          reports, and issue digital prescriptions.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <DoctorProfileAndSlots
            user={user}
            doctorRecord={doctorRecord}
            slots={slots}
            onUpdated={loadDoctorData}
            notify={notify}
          />
        </div>
        <div className="lg:col-span-8">
          <DoctorAppointmentsAndRx
            doctorRecord={doctorRecord}
            appointments={appointments}
            reportsByAppointment={reportsByAppointment}
            onStatusChanged={loadDoctorData}
            notify={notify}
          />
        </div>
      </div>
    </div>
  );
}