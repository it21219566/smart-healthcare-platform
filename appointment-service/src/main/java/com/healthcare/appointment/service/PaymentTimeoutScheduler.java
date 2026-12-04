package com.healthcare.appointment.service;

import com.healthcare.appointment.entity.Appointment;
import com.healthcare.appointment.entity.AppointmentStatus;
import com.healthcare.appointment.repository.AppointmentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class PaymentTimeoutScheduler {

    private final AppointmentRepository appointmentRepository;
    private final PaymentResultConsumer paymentResultConsumer;

    @Scheduled(fixedDelay = 60000)
    public void cancelExpiredPendingBookings() {
        List<Appointment> expired = appointmentRepository
                .findByStatusAndPaymentExpiresAtBefore(AppointmentStatus.PENDING_PAYMENT, LocalDateTime.now());

        for (Appointment appt : expired) {
            appt.setStatus(AppointmentStatus.CANCELLED);
            appointmentRepository.save(appt);
            paymentResultConsumer.releaseDoctorSlot(appt.getSlotId());
            log.warn("Saga TIMEOUT compensation: appt #{} expired -> CANCELLED & slot #{} unlocked",
                    appt.getId(), appt.getSlotId());
        }
    }
}