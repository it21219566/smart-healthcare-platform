"use client";

import { X } from "lucide-react";

export default function StatusBanner({ message, onClear }) {
  if (!message) return null;

  const isError = /error|failed|declined|expired|not found|cannot/i.test(message);

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-8"
    >
      <div
        className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-[15px] ${
          isError
            ? "border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]"
            : "border-[#B2DFD9] bg-[#E6F3F1] text-[#102421]"
        }`}
      >
        <span className="font-medium">{message}</span>
        <button
          type="button"
          onClick={onClear}
          className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[13px] font-semibold transition-[background-color,color] duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E63] ${
            isError
              ? "text-[#9F1239] hover:bg-[#FFE4E6]"
              : "text-[#0D6E63] hover:bg-[#D2EAE6]"
          }`}
        >
          <X className="h-4 w-4" />
          Dismiss
        </button>
      </div>
    </div>
  );
}