"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { authService } from "@/services/authService";

export default function PasswordRotationGate({ onSuccess, notify }) {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const updatedAuth = await authService.changePassword(form);
      localStorage.setItem("token", updatedAuth.token);
      localStorage.setItem("user", JSON.stringify(updatedAuth));
      notify("Password updated. Full account access is now unlocked.");
      onSuccess(updatedAuth);
    } catch (err) {
      notify("Password change failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[#D8E2DF] bg-white p-6 sm:p-8">
      <div className="mb-5 border-b border-[#D8E2DF] pb-4">
        <div className="flex items-center gap-2.5 text-[#0D6E63]">
          <ShieldCheck className="h-5 w-5 shrink-0" />
          <h1 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]">
            Update your temporary password
          </h1>
        </div>
        <p className="mt-2 max-w-[60ch] text-[15px] text-[#4B615D]">
          Your account was provisioned with a one-time password. Set a new password with at least 8
          characters, uppercase and lowercase letters, a digit, and a symbol to continue.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="current-password"
            className="mb-1 block text-[13px] font-semibold text-[#102421]"
          >
            Current one-time password
          </label>
          <input
            id="current-password"
            type="password"
            required
            placeholder="Enter temporary password"
            value={form.currentPassword}
            onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
            className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3.5 py-2.5 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="new-password"
            className="mb-1 block text-[13px] font-semibold text-[#102421]"
          >
            New strong password
          </label>
          <input
            id="new-password"
            type="password"
            required
            minLength={8}
            placeholder="e.g. Health@2026!"
            value={form.newPassword}
            onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
            className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3.5 py-2.5 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-[#0D6E63] px-4 py-3 text-[15px] font-semibold text-white transition-[background-color,opacity] duration-150 ease-out hover:bg-[#0A584F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E63] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Updating password..." : "Update password and unlock portal"}
        </button>
      </form>
    </section>
  );
}