package com.healthcare.appointment.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentEvent {
    private Long paymentId;
    private Long appointmentId;
    private String orderId;
    private Double amount;
    private String status;        // COMPLETED | FAILED | REFUNDED
    private String failureReason;
}