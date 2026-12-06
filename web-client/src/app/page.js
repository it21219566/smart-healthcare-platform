"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

export default function AuthPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
      const payload = isLogin
        ? { email: form.email, password: form.password }
        : { ...form, role: "PATIENT" };

      const data = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data));
      router.push("/dashboard");
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center bg-[#F6F8F7] px-4 py-12 text-[#102421]"
      style={{
        backgroundImage:
          "radial-gradient(60% 45% at 50% 0%, rgba(13, 110, 99, 0.08) 0%, rgba(246, 248, 247, 0) 100%)",
      }}
    >
      <div className="w-full max-w-md space-y-6">
        {/* Brand Masthead */}
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D6E63] text-white">
            <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5" aria-hidden="true">
              <path
                d="M10 4v12M4 10h12"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <h1 className="font-display text-[36px] font-semibold leading-none tracking-[-0.03em] text-[#102421]">
            SmartHealth.lk
          </h1>
          <p className="mx-auto mt-2.5 max-w-[38ch] text-[15px] text-[#4B615D]">
            Verified Sri Lankan specialist channeling, video consultations, and digital
            prescriptions.
          </p>
        </div>

        {/* Auth Card */}
        <section className="rounded-2xl border border-[#D8E2DF] bg-white p-6 shadow-sm sm:p-8">
          <div
            role="tablist"
            aria-label="Account access mode"
            className="mb-6 grid grid-cols-2 rounded-xl border border-[#D8E2DF] bg-[#EFF4F2] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={isLogin}
              onClick={() => {
                setIsLogin(true);
                setError("");
              }}
              className={`rounded-lg py-2 text-[13px] font-semibold transition-[background-color,color] duration-150 ease-out ${
                isLogin
                  ? "bg-white text-[#102421] shadow-sm"
                  : "text-[#4B615D] hover:text-[#102421]"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isLogin}
              onClick={() => {
                setIsLogin(false);
                setError("");
              }}
              className={`rounded-lg py-2 text-[13px] font-semibold transition-[background-color,color] duration-150 ease-out ${
                !isLogin
                  ? "bg-white text-[#102421] shadow-sm"
                  : "text-[#4B615D] hover:text-[#102421]"
              }`}
            >
              Patient sign up
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-4 py-3 text-[13px] font-medium text-[#9F1239]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label
                  htmlFor="auth-full-name"
                  className="mb-1 block text-[13px] font-semibold text-[#102421]"
                >
                  Patient full name
                </label>
                <input
                  id="auth-full-name"
                  type="text"
                  required
                  placeholder="Nimal Silva"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3.5 py-2.5 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1 block text-[13px] font-semibold text-[#102421]"
              >
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                placeholder="name@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3.5 py-2.5 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1 block text-[13px] font-semibold text-[#102421]"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                placeholder={isLogin ? "Enter your password" : "Min 8 chars, upper, lower, digit, symbol"}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-lg border border-[#D8E2DF] bg-[#F6F8F7] px-3.5 py-2.5 text-[15px] text-[#102421] transition-[border-color,background-color] duration-150 ease-out focus:border-[#0D6E63] focus:bg-white focus:outline-none"
              />
            </div>

            {!isLogin && (
              <p className="rounded-xl bg-[#EFF4F2] px-3.5 py-2.5 text-[13px] text-[#4B615D]">
                Public registration is for <strong className="text-[#102421]">patients</strong>.
                Doctors are onboarded by the platform administrator.
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 w-full rounded-xl bg-[#0D6E63] px-4 py-3 text-[15px] font-semibold text-white transition-[background-color,opacity] duration-150 ease-out hover:bg-[#0A584F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E63] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Processing..." : isLogin ? "Sign in to portal" : "Create patient account"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}