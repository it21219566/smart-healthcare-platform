package com.healthcare.payment.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.healthcare.payment.dto.PaymentEvent;
import com.healthcare.payment.entity.Payment;
import com.healthcare.payment.entity.PaymentStatus;
import com.healthcare.payment.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jms.core.JmsTemplate;
import org.springframework.web.bind.annotation.*;

import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
@Slf4j
public class PaymentController {

    private static final String PAYMENT_RESULT_QUEUE = "payment.result.queue";

    private final PaymentRepository paymentRepository;
    private final JmsTemplate jmsTemplate;
    private final ObjectMapper objectMapper;

    @Value("${payhere.merchant-id}")
    private String merchantId;

    @Value("${payhere.merchant-secret}")
    private String merchantSecret;

    // 1. Initiate a payment for a PENDING_PAYMENT appointment
    @PostMapping("/initiate")
    public ResponseEntity<?> initiatePayment(@RequestBody Map<String, Object> body) {
        Long appointmentId = Long.valueOf(body.get("appointmentId").toString());
        Long patientId = Long.valueOf(body.get("patientId").toString());
        Double amount = Double.valueOf(body.get("amount").toString());
        String currency = body.getOrDefault("currency", "LKR").toString();

        // Reuse existing pending payment if patient reopened checkout
        Payment payment = paymentRepository.findByAppointmentId(appointmentId)
                .filter(p -> p.getStatus() == PaymentStatus.PENDING)
                .orElseGet(() -> paymentRepository.save(Payment.builder()
                        .orderId("SH-" + appointmentId + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase())
                        .appointmentId(appointmentId)
                        .patientId(patientId)
                        .amount(amount)
                        .currency(currency)
                        .status(PaymentStatus.PENDING)
                        .provider("SANDBOX_CARD")
                        .createdAt(LocalDateTime.now())
                        .updatedAt(LocalDateTime.now())
                        .build()));

        String payHereHash = generatePayHereHash(payment.getOrderId(), payment.getAmount(), payment.getCurrency());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("payment", payment);
        response.put("payhere", Map.of(
                "merchantId", merchantId,
                "orderId", payment.getOrderId(),
                "amount", String.format(Locale.ROOT, "%.2f", payment.getAmount()),
                "currency", payment.getCurrency(),
                "hash", payHereHash
        ));

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // 2. Sandbox Checkout Execution (Approve or Simulate Decline to test Saga Commit & Rollback)
    @PostMapping("/{paymentId}/process")
    public ResponseEntity<?> processSandboxPayment(
            @PathVariable Long paymentId,
            @RequestBody Map<String, Object> body) {

        boolean simulateSuccess = Boolean.parseBoolean(String.valueOf(body.getOrDefault("simulateSuccess", true)));
        String reason = String.valueOf(body.getOrDefault("reason", "Card declined by issuer"));

        return paymentRepository.findById(paymentId).map(payment -> {
            // Idempotency guard
            if (payment.getStatus() != PaymentStatus.PENDING) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("message", "Payment already finalized with status: " + payment.getStatus()));
            }

            if (simulateSuccess) {
                payment.setStatus(PaymentStatus.COMPLETED);
                payment.setTransactionRef("TXN-" + UUID.randomUUID().toString().substring(0, 10).toUpperCase());
                payment.setFailureReason(null);
            } else {
                payment.setStatus(PaymentStatus.FAILED);
                payment.setFailureReason(reason);
            }
            payment.setUpdatedAt(LocalDateTime.now());
            Payment saved = paymentRepository.save(payment);

            publishPaymentResult(saved);
            return ResponseEntity.ok(saved);
        }).orElse(ResponseEntity.notFound().build());
    }

    // 3. PayHere Server-to-Server Webhook (status_code: 2 = Success, -1/-2/-3 = Canceled/Failed/Chargedback)
    @PostMapping("/payhere/notify")
    public ResponseEntity<String> handlePayHereWebhook(@RequestParam Map<String, String> params) {
        String orderId = params.get("order_id");
        String statusCode = params.get("status_code");
        String receivedSig = params.get("md5sig");

        String expectedSig = md5Upper(
                params.getOrDefault("merchant_id", "") +
                orderId +
                params.getOrDefault("payhere_amount", "") +
                params.getOrDefault("payhere_currency", "") +
                statusCode +
                md5Upper(merchantSecret)
        );

        if (!expectedSig.equalsIgnoreCase(receivedSig)) {
            log.warn("Invalid PayHere MD5 signature for order {}", orderId);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Invalid signature");
        }

        paymentRepository.findByOrderId(orderId).ifPresent(payment -> {
            if (payment.getStatus() != PaymentStatus.PENDING) return;
            payment.setProvider("PAYHERE");
            payment.setTransactionRef(params.get("payment_id"));
            if ("2".equals(statusCode)) {
                payment.setStatus(PaymentStatus.COMPLETED);
            } else {
                payment.setStatus(PaymentStatus.FAILED);
                payment.setFailureReason("PayHere status_code=" + statusCode);
            }
            payment.setUpdatedAt(LocalDateTime.now());
            publishPaymentResult(paymentRepository.save(payment));
        });

        return ResponseEntity.ok("OK");
    }

    // 4. Fetch payment history for a patient
    @GetMapping("/patient/{patientId}")
    public ResponseEntity<List<Payment>> getPatientPayments(@PathVariable Long patientId) {
        return ResponseEntity.ok(paymentRepository.findByPatientIdOrderByCreatedAtDesc(patientId));
    }

    private void publishPaymentResult(Payment payment) {
        try {
            PaymentEvent event = PaymentEvent.builder()
                    .paymentId(payment.getId())
                    .appointmentId(payment.getAppointmentId())
                    .orderId(payment.getOrderId())
                    .amount(payment.getAmount())
                    .status(payment.getStatus().name())
                    .failureReason(payment.getFailureReason())
                    .build();
            jmsTemplate.convertAndSend(PAYMENT_RESULT_QUEUE, objectMapper.writeValueAsString(event));
            log.info("Published PaymentEvent to {}: apptId={}, status={}",
                    PAYMENT_RESULT_QUEUE, payment.getAppointmentId(), payment.getStatus());
        } catch (Exception e) {
            log.error("Failed to publish PaymentEvent to ActiveMQ: {}", e.getMessage());
        }
    }

    private String generatePayHereHash(String orderId, Double amount, String currency) {
        String formattedAmount = String.format(Locale.ROOT, "%.2f", amount);
        return md5Upper(merchantId + orderId + formattedAmount + currency + md5Upper(merchantSecret));
    }

    private String md5Upper(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("MD5");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return String.format("%032X", new BigInteger(1, digest));
        } catch (Exception e) {
            throw new RuntimeException("MD5 hashing failed", e);
        }
    }
}