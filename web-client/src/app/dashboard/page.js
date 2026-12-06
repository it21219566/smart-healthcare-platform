"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardHeader from "@/components/common/DashboardHeader";
import StatusBanner from "@/components/layout/StatusBanner";
import PasswordRotationGate from "@/components/auth/PasswordRotationGate";
import PatientWorkspace from "@/components/patient/PatientWorkspace";
import DoctorWorkspace from "@/components/doctor/DoctorWorkspace";
import AdminWorkspace from "@/components/admin/AdminWorkspace";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("user");
    if (!saved) {
      router.push("/");
      return;
    }
    setUser(JSON.parse(saved));
  }, [router]);

  const handleLogout = () => {
    localStorage.clear();
    router.push("/");
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#102421]">
      <DashboardHeader user={user} onLogout={handleLogout} />
      <StatusBanner message={statusMsg} onClear={() => setStatusMsg("")} />

      {user.passwordChangeRequired ? (
        <main className="mx-auto max-w-xl px-4 py-12 sm:px-6">
          <PasswordRotationGate onSuccess={setUser} notify={setStatusMsg} />
        </main>
      ) : (
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {user.role === "PATIENT" && <PatientWorkspace user={user} notify={setStatusMsg} />}
          {user.role === "DOCTOR" && <DoctorWorkspace user={user} notify={setStatusMsg} />}
          {user.role === "ADMIN" && <AdminWorkspace notify={setStatusMsg} />}
        </main>
      )}
    </div>
  );
}