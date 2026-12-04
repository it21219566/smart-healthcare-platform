import { apiRequest } from "@/lib/api";

export const paymentService = {
  initiate: (payload) =>
    apiRequest("/api/payments/initiate", { method: "POST", body: JSON.stringify(payload) }),

  processSandbox: (paymentId, simulateSuccess, reason = "") =>
    apiRequest(`/api/payments/${paymentId}/process`, {
      method: "POST",
      body: JSON.stringify({ simulateSuccess, reason }),
    }),

  getPatientPayments: (patientId) => apiRequest(`/api/payments/patient/${patientId}`),
};