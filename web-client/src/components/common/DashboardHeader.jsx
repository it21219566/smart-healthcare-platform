"use client";

import { LogOut } from "lucide-react";

const ROLE_LABELS = {
  PATIENT: "Patient portal",
  DOCTOR: "Doctor console",
  ADMIN: "Admin registry",
};

export default function DashboardHeader({ user, onLogout }) {
  const portalLabel = ROLE_LABELS[user?.role] || "Clinical portal";

  return (
    <header className="sticky top-0 z-30 border-b border-[#D8E2DF] bg-[#F6F8F7]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D6E63] text-white"
          >
            <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
              <path
                d="M10 4v12M4 10h12"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]">
            SmartHealth.lk
          </span>
        </div>

        <div className="flex items-center gap-5">
          {user && (
            <div className="hidden text-right sm:block">
              <p className="text-[15px] font-semibold leading-tight text-[#102421]">
                {user.fullName || user.email}
              </p>
              <p className="text-[13px] leading-tight text-[#4B615D]">{portalLabel}</p>
            </div>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E2DF] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#102421] transition-[background-color,border-color,color] duration-150 ease-out hover:border-[#B8C9C4] hover:bg-[#EFF4F2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E63] focus-visible:ring-offset-2"
          >
            <LogOut className="h-4 w-4 text-[#4B615D]" />
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}