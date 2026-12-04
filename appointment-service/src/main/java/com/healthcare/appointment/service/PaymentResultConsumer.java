package com.healthcare.appointment.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.healthcare.appointment.dto.AppointmentEvent;
import com.healthcare.appointment.dto.PaymentEvent;
import com.healthcare.appointment.entity.Appointment;
import com.healthcare.appointment.entity.AppointmentStatus;
import com.healthcare.appointment.repository.AppointmentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.jms.annotation.JmsListener;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentResultConsumer {

    private final AppointmentRepository appointmentRepository;
    private final RestTemplate restTemplate;
    private final NotificationPublisher notificationPublisher;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${services.doctor-service-url}")
    private String doctorServiceUrl;

    @JmsListener(destination = "payment.result.queue")
    public void onPaymentResult(String messageJson) {
        try {
            PaymentEvent event = objectMapper.readValue(messageJson, PaymentEvent.class);
            log.info("Saga received PaymentEvent: apptId={}, status={}", event.getAppointmentId(), event.getStatus());

            appointmentRepository.findById(event.getAppointmentId()).ifPresent(appt -> {
                if (appt.getStatus() != AppointmentStatus.PENDING_PAYMENT) {
                    log.warn("Ignoring PaymentEvent for appt #{} already in status {}", appt.getId(), appt.getStatus());
                    return;
                }

                if ("COMPLETED".equalsIgnoreCase(event.getStatus())) {
                    // SAGA COMMIT: Confirm appointment, generate Jitsi room, notify patient & doctor
                    appt.setStatus(AppointmentStatus.CONFIRMED);
                    appt.setMeetingLink("https://meet.jit.si/SmartHealth-Consult-" + UUID.randomUUID().toString().substring(0, 8));
                    Appointment confirmed = appointmentRepository.save(appt);

                    notificationPublisher.publishAppointmentEvent(AppointmentEvent.builder()
                            .appointmentId(confirmed.getId())
                            .eventType("BOOKED")
                            .patientName(confirmed.getPatientName())
                            .patientEmail(confirmed.getPatientEmail())
                            .patientPhone(confirmed.getPatientPhone())
                            .doctorName(confirmed.getDoctorName())
                            .doctorEmail(confirmed.getDoctorEmail())
                            .appointmentDate(String.valueOf(confirmed.getAppointmentDate()))
                            .startTime(String.valueOf(confirmed.getStartTime()))
                            .meetingLink(confirmed.getMeetingLink())
                            .build());
                    log.info("Saga COMMITTED for appt #{} -> CONFIRMED", confirmed.getId());
                } else {
                    // SAGA COMPENSATING TRANSACTION: Mark failed & release locked slot in doctor-service
                    appt.setStatus(AppointmentStatus.PAYMENT_FAILED);
                    Appointment failed = appointmentRepository.save(appt);
                    releaseDoctorSlot(failed.getSlotId());

                    notificationPublisher.publishAppointmentEvent(AppointmentEvent.builder()
                            .appointmentId(failed.getId())
                            .eventType("PAYMENT_FAILED")
                            .patientName(failed.getPatientName())
                            .patientEmail(failed.getPatientEmail())
                            .patientPhone(failed.getPatientPhone())
                            .doctorName(failed.getDoctorName())
                            .doctorEmail(failed.getDoctorEmail())
                            .appointmentDate(String.valueOf(failed.getAppointmentDate()))
                            .startTime(String.valueOf(failed.getStartTime()))
                            .meetingLink("N/A (Payment failed - slot released)")
                            .build());
                    log.warn("Saga ROLLED BACK for appt #{} -> slot #{} released", failed.getId(), failed.getSlotId());
                }
            });
        } catch (Exception e) {
            log.error("Error processing payment.result.queue event: {}", e.getMessage());
        }
    }

    public void releaseDoctorSlot(Long slotId) {
        try {
            String unlockUrl = doctorServiceUrl + "/api/doctors/slots/" + slotId + "/book?booked=false";
            restTemplate.exchange(unlockUrl, HttpMethod.PUT, null, Map.class);
        } catch (Exception e) {
            log.error("Compensation failed while unlocking slot #{}: {}", slotId, e.getMessage());
        }
    }
}