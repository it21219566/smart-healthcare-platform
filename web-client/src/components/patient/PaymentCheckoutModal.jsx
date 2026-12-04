"use client";

import { useState } from "react";
import { CreditCard, ShieldCheck, XCircle, CheckCircle2 } from "lucide-react";
import { paymentService } from "@/services/paymentService";

export default function PaymentCheckoutModal({ pendingBooking, onFinished, onClose, notify }) {
  const [processing, setProcessing] = useState(false);

  if (!pendingBooking) return null;
  const { appointment, payment } = pendingBooking;

  const handleSandboxDecision = async (simulateSuccess) => {
    setProcessing(true);
    try {
      await paymentService.processSandbox(
        payment.id,
        simulateSuccess,
        simulateSuccess ? "" : "Insufficient funds / Card declined (Sandbox)"
      );

      if (simulateSuccess) {
        notify(
          `Payment ${payment.orderId} succeeded! Saga committed: Appointment #${appointment.id} is CONFIRMED and confirmation email sent.`
        );
      } else {
        notify(
          `Payment ${payment.orderId} declined! Saga rollback triggered: Appointment #${appointment.id} marked PAYMENT_FAILED and slot released.`
        );
      }

      // Brief pause so ActiveMQ consumer finishes updating appointment_db before UI reloads
      setTimeout(() => {
        onFinished();
      }, 700);
    } catch (err) {
      notify("Payment error: " + err.message);
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-[#fed352]/50 rounded-2xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#fed352] flex items-center gap-2">
            <CreditCard className="w-5 h-5" /> Complete Consultation Payment
          </h3>
          <button
            onClick={onClose}
            disabled={processing}
            className="text-xs text-slate-400 hover:text-white"
          >
            Pay Later (10m hold)
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-400">Order Reference</span>
            <span className="font-mono font-semibold text-white">{payment.orderId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Appointment</span>
            <span className="text-white font-semibold">
              #{appointment.id} • {appointment.doctorName}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Slot</span>
            <span className="text-slate-200">
              {appointment.appointmentDate} at {String(appointment.startTime).slice(0, 5)}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-slate-700 text-sm">
            <span className="text-slate-300 font-semibold">Total Fee</span>
            <span className="text-emerald-400 font-bold">
              LKR {Number(payment.amount).toLocaleString()}
            </span>
          </div>
        </div>

        <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          Slot is locked for 10 minutes. Choose a sandbox outcome below to verify Saga commit or compensating rollback.
        </p>

        <div className="space-y-2.5 pt-1">
          <button
            disabled={processing}
            onClick={() => handleSandboxDecision(true)}
            className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            {processing ? "Processing..." : `Pay LKR ${payment.amount} (Approve Payment)`}
          </button>

          <button
            disabled={processing}
            onClick={() => handleSandboxDecision(false)}
            className="w-full py-2.5 rounded-lg bg-red-600/90 hover:bg-red-500 text-white font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <XCircle className="w-4 h-4" />
            Simulate Card Decline (Trigger Saga Rollback)
          </button>
        </div>
      </div>
    </div>
  );
}