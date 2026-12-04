package com.healthcare.appointment.controller;

import com.healthcare.appointment.dto.AppointmentEvent;
import com.healthcare.appointment.entity.Appointment;
import com.healthcare.appointment.entity.AppointmentStatus;
import com.healthcare.appointment.repository.AppointmentRepository;
import com.healthcare.appointment.service.NotificationPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/appointments")
@RequiredArgsConstructor
@Slf4j
public class AppointmentController {

    private final AppointmentRepository appointmentRepository;
    private final RestTemplate restTemplate;
    private final NotificationPublisher notificationPublisher;

    @Value("${services.doctor-service-url}")
    private String doctorServiceUrl;

    // 1. Book an Appointment (Sync REST slot lock -> PENDING_PAYMENT Saga state with rollback guard)
    @PostMapping("/book")
    public ResponseEntity<?> bookAppointment(@RequestBody Appointment request) {
        String lockSlotUrl = doctorServiceUrl + "/api/doctors/slots/" + request.getSlotId() + "/book?booked=true";

        // Step 1: Synchronously verify and lock the slot in doctor-service
        try {
            restTemplate.exchange(lockSlotUrl, HttpMethod.PUT, null, Map.class);
        } catch (HttpClientErrorException.Conflict e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "Selected time slot is already booked."));
        } catch (HttpClientErrorException.Gone e) {
            return ResponseEntity.status(HttpStatus.GONE)
                    .body(Map.of("message", "Selected time slot has expired and cannot be booked."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("message", "Unable to verify slot with Doctor Service: " + e.getMessage()));
        }

        // Step 2: Reserve appointment in PENDING_PAYMENT state (10-minute payment window)
        // If local persistence fails, immediately release the locked slot in doctor-service.
        request.setStatus(AppointmentStatus.PENDING_PAYMENT);
        request.setCreatedAt(LocalDateTime.now());
        request.setPaymentExpiresAt(LocalDateTime.now().plusMinutes(10));
        request.setMeetingLink(null);

        try {
            Appointment saved = appointmentRepository.save(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (Exception e) {
            log.error("Failed to save appointment for slot #{}. Rolling back slot lock: {}",
                    request.getSlotId(), e.getMessage());
            releaseSlot(request.getSlotId());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Failed to save appointment. Locked time slot has been released."));
        }
    }

    // 2. Get Appointments for a Patient
    @GetMapping("/patient/{patientId}")
    public ResponseEntity<List<Appointment>> getPatientAppointments(@PathVariable Long patientId) {
        return ResponseEntity.ok(appointmentRepository.findByPatientIdOrderByCreatedAtDesc(patientId));
    }

    // 3. Get Appointments for a Doctor
    @GetMapping("/doctor/{doctorId}")
    public ResponseEntity<List<Appointment>> getDoctorAppointments(@PathVariable Long doctorId) {
        return ResponseEntity.ok(appointmentRepository.findByDoctorIdOrderByCreatedAtDesc(doctorId));
    }

    // 4. Update Appointment Status (Cancel / Complete / Reject)
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(
            @PathVariable Long id,
            @RequestParam AppointmentStatus status) {

        return appointmentRepository.findById(id)
                .map(appointment -> {
                    appointment.setStatus(status);
                    Appointment updated = appointmentRepository.save(appointment);

                    // If cancelled, rejected, or payment failed, release the slot in doctor-service
                    if (status == AppointmentStatus.CANCELLED
                            || status == AppointmentStatus.REJECTED
                            || status == AppointmentStatus.PAYMENT_FAILED) {
                        releaseSlot(appointment.getSlotId());
                    }

                    // Publish status change notification to ActiveMQ
                    notificationPublisher.publishAppointmentEvent(AppointmentEvent.builder()
                            .appointmentId(updated.getId())
                            .eventType(status.name())
                            .patientName(updated.getPatientName())
                            .patientEmail(updated.getPatientEmail())
                            .patientPhone(updated.getPatientPhone())
                            .doctorName(updated.getDoctorName())
                            .doctorEmail(updated.getDoctorEmail())
                            .appointmentDate(String.valueOf(updated.getAppointmentDate()))
                            .startTime(String.valueOf(updated.getStartTime()))
                            .meetingLink(updated.getMeetingLink())
                            .build());

                    return ResponseEntity.ok(updated);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    private void releaseSlot(Long slotId) {
        if (slotId == null) return;
        try {
            String unlockUrl = doctorServiceUrl + "/api/doctors/slots/" + slotId + "/book?booked=false";
            restTemplate.exchange(unlockUrl, HttpMethod.PUT, null, Map.class);
            log.info("Compensating action succeeded: released slot #{} in doctor-service", slotId);
        } catch (Exception ex) {
            log.error("Compensating action failed: could not release slot #{} in doctor-service: {}",
                    slotId, ex.getMessage());
        }
    }
}