"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Clock, X } from "lucide-react";
import { paymentService } from "@/services/paymentService";

function formatLkr(amount) {
  return `LKR ${Number(amount || 0).toLocaleString("en-LK")}`;
}

function formatCountdown(seconds) {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function PaymentCheckoutModal({ pendingBooking, notify, onClose, onFinished }) {
  const [processing, setProcessing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(600);

  useEffect(() => {
    if (!pendingBooking) return;

    const expiryRaw = pendingBooking.appointment?.paymentExpiresAt;
    const computeRemaining = () => {
      if (!expiryRaw) return 600;
      const expiryMs = new Date(expiryRaw).getTime();
      if (Number.isNaN(expiryMs)) return 600;
      const diff = Math.floor((expiryMs - Date.now()) / 1000);
      // Guard against server/browser timezone offset on naive LocalDateTime strings
      if (diff <= 0 || diff > 900) return 600;
      return diff;
    };

    setSecondsLeft(computeRemaining());

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [pendingBooking]);

  if (!pendingBooking) return null;

  const { appointment, payment } = pendingBooking;
  const amount = payment?.amount ?? appointment?.consultationFee ?? 2500;
  const orderRef = payment?.orderId || `SH-${appointment?.id}`;

  const handlePaymentDecision = async (simulateSuccess) => {
    if (!payment?.id) {
      notify("Payment reference is missing. Please try booking again.");
      return;
    }

    setProcessing(true);
    try {
      await paymentService.processSandbox(
        payment.id,
        simulateSuccess,
        simulateSuccess ? "PayHere sandbox payment approved" : "Card declined by issuer (Simulated)"
      );

      if (simulateSuccess) {
        notify(
          `Payment approved for Appointment #${appointment.id}. Your consultation is confirmed and your video link is ready.`
        );
      } else {
        notify(
          `Payment declined for Appointment #${appointment.id}. The reserved time slot has been released.`
        );
      }

      onFinished();
    } catch (err) {
      notify("Payment processing failed: " + err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#102421]/50 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#D8E2DF] bg-white shadow-xl">
        {/* Top Bar */}
        <div className="flex items-start justify-between border-b border-[#D8E2DF] p-6">
          <div>
            <h3
              id="checkout-modal-title"
              className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#102421]"
            >
              Complete consultation payment
            </h3>
            <p className="mt-1 text-[13px] text-[#4B615D] tabular-nums">
              Order reference {orderRef}
            </p>
          </div>
          <button
            type="button"
            disabled={processing}
            onClick={onClose}
            aria-label="Close payment modal"
            className="rounded-lg p-1.5 text-[#4B615D] transition-[background-color,color] duration-150 ease-out hover:bg-[#EFF4F2] hover:text-[#102421]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Reservation Summary */}
        <div className="space-y-4 p-6">
          <div className="flex items-center justify-between rounded-xl bg-[#FFFBEB] px-4 py-3 text-[13px] text-[#92400E]">
            <span className="inline-flex items-center gap-2 font-medium">
              <Clock className="h-4 w-4" />
              Slot reservation window
            </span>
            <span className="font-semibold tabular-nums">{formatCountdown(secondsLeft)}</span>
          </div>

          <dl className="divide-y divide-[#D8E2DF] text-[15px]">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#4B615D]">Specialist</dt>
              <dd className="font-semibold text-[#102421]">{appointment?.doctorName}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#4B615D]">Specialty</dt>
              <dd className="text-[#102421]">{appointment?.specialty}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[#4B615D]">Schedule</dt>
              <dd className="text-[#102421] tabular-nums">
                {appointment?.appointmentDate} at {String(appointment?.startTime || "").slice(0, 5)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="font-semibold text-[#102421]">Total due</dt>
              <dd className="text-[15px] font-bold text-[#0D6E63] tabular-nums">
                {formatLkr(amount)}
              </dd>
            </div>
          </dl>

          <p className="flex items-center gap-2 text-[13px] text-[#4B615D]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0D6E63]" />
            PayHere Sandbox checkout. Approving confirms your Jitsi link; declining releases the
            slot immediately.
          </p>

          {/* Actions */}
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={processing || secondsLeft === 0}
              onClick={() => handlePaymentDecision(true)}
              className="w-full rounded-xl bg-[#0D6E63] px-4 py-3 text-[15px] font-semibold text-white tabular-nums transition-[background-color,opacity] duration-150 ease-out hover:bg-[#0A584F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E63] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {processing ? "Processing payment..." : `Approve payment (${formatLkr(amount)})`}
            </button>

            <button
              type="button"
              disabled={processing}
              onClick={() => handlePaymentDecision(false)}
              className="w-full rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-4 py-2.5 text-[15px] font-semibold text-[#BE123C] transition-[background-color,border-color,opacity] duration-150 ease-out hover:border-[#FDA4AF] hover:bg-[#FFE4E6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BE123C] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Simulate card decline
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}