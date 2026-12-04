package com.healthcare.payment.repository;

import com.healthcare.payment.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByOrderId(String orderId);
    Optional<Payment> findByAppointmentId(Long appointmentId);
    List<Payment> findByPatientIdOrderByCreatedAtDesc(Long patientId);
}