package com.healthcare.doctor.controller;

import com.healthcare.doctor.entity.AvailabilitySlot;
import com.healthcare.doctor.entity.Doctor;
import com.healthcare.doctor.entity.Prescription;
import com.healthcare.doctor.repository.AvailabilitySlotRepository;
import com.healthcare.doctor.repository.DoctorRepository;
import com.healthcare.doctor.repository.PrescriptionRepository;
import com.healthcare.doctor.service.SlotExpirationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/doctors")
@RequiredArgsConstructor
public class DoctorController {

    private final DoctorRepository doctorRepository;
    private final AvailabilitySlotRepository slotRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final SlotExpirationService slotExpirationService;

    // 1A. Admin-Only Endpoint: Create Verified Doctor Profile during onboarding
    @PostMapping("/admin/create")
    public ResponseEntity<?> adminCreateDoctorProfile(
            @RequestHeader("X-User-Role") String role,
            @RequestBody Doctor request) {

        if (!"ADMIN".equals(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Only ADMIN can create doctor profiles"));
        }

        Doctor doctor = doctorRepository.findByUserId(request.getUserId()).orElse(new Doctor());
        doctor.setUserId(request.getUserId());
        doctor.setFullName(request.getFullName());
        doctor.setEmail(request.getEmail() != null ? request.getEmail().trim().toLowerCase(Locale.ROOT) : "");
        doctor.setSpecialty(request.getSpecialty());
        doctor.setQualification(request.getQualification());
        doctor.setSlmcRegNumber(request.getSlmcRegNumber());
        doctor.setConsultationFee(request.getConsultationFee());
        doctor.setVerified(true);

        return ResponseEntity.status(HttpStatus.CREATED).body(doctorRepository.save(doctor));
    }

    // 1B. Doctor updates their own profile
    @RequestMapping(value = {"/profile", "/me"}, method = {RequestMethod.POST, RequestMethod.PUT})
    public ResponseEntity<?> saveProfile(
            @RequestHeader(value = "X-User-Id", required = false) Long headerUserId,
            @RequestBody Doctor request) {

        Long userId = headerUserId != null ? headerUserId : request.getUserId();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "Missing user ID."));
        }

        Doctor doctor = doctorRepository.findByUserId(userId).orElse(new Doctor());
        doctor.setUserId(userId);
        doctor.setFullName(request.getFullName());
        doctor.setEmail(request.getEmail() != null ? request.getEmail().trim().toLowerCase(Locale.ROOT) : "");
        doctor.setSpecialty(request.getSpecialty());
        doctor.setQualification(request.getQualification());
        doctor.setSlmcRegNumber(request.getSlmcRegNumber());
        doctor.setConsultationFee(request.getConsultationFee());

        return ResponseEntity.ok(doctorRepository.save(doctor));
    }

    // 1C. Logged-in doctor profile lookup helpers
    @GetMapping({"/me", "/profile"})
    public ResponseEntity<Doctor> getMyProfile(
            @RequestHeader(value = "X-User-Id", required = false) Long userId) {
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return doctorRepository.findByUserId(userId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<Doctor> getByUserId(@PathVariable Long userId) {
        return doctorRepository.findByUserId(userId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{doctorId:\\d+}")
    public ResponseEntity<Doctor> getById(@PathVariable Long doctorId) {
        return doctorRepository.findById(doctorId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // 2. Public Search: Browse verified doctors by specialty
    @GetMapping("/search")
    public ResponseEntity<List<Doctor>> searchDoctors(
            @RequestParam(required = false) String specialty) {
        if (specialty == null || specialty.isBlank()) {
            return ResponseEntity.ok(doctorRepository.findByVerifiedTrue());
        }
        return ResponseEntity.ok(
                doctorRepository.findByVerifiedTrueAndSpecialtyContainingIgnoreCase(specialty.trim())
        );
    }

    // 3. Get all doctors (restored /all route used by Admin and Doctor dashboards)
    @GetMapping({"/all", ""})
    public ResponseEntity<List<Doctor>> getAllDoctors() {
        return ResponseEntity.ok(doctorRepository.findAll());
    }

    // 4. Admin Endpoint: Verify a doctor
    @PutMapping("/{doctorId}/verify")
    public ResponseEntity<?> verifyDoctor(
            @PathVariable Long doctorId,
            @RequestHeader("X-User-Role") String role,
            @RequestParam(defaultValue = "true") boolean verified) {
        if (!"ADMIN".equals(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Only ADMIN can verify doctors"));
        }
        return doctorRepository.findById(doctorId)
                .map(doc -> {
                    doc.setVerified(verified);
                    return ResponseEntity.ok(doctorRepository.save(doc));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // 5. Doctor publishes an availability window (min 30 mins, past dates blocked) -> auto-slices into 10-min slots
    @PostMapping("/{doctorId}/slots")
    public ResponseEntity<?> addSlot(
            @PathVariable Long doctorId,
            @RequestBody AvailabilitySlot request) {

        LocalDate date = request.getAvailableDate();
        LocalTime start = request.getStartTime();
        LocalTime end = request.getEndTime();

        if (date == null || start == null || end == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Date, start time, and end time are required."));
        }

        if (date.isBefore(slotExpirationService.today())) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Cannot create availability slots for a past date."));
        }

        long totalMinutes = Duration.between(start, end).toMinutes();
        if (totalMinutes < 30) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Minimum availability window is 30 minutes."));
        }

        slotExpirationService.expireOverdueUnbookedSlots();
        List<AvailabilitySlot> existingSlots =
                slotRepository.findByDoctorIdAndAvailableDateAndExpiredFalse(doctorId, date);

        List<AvailabilitySlot> generatedSlots = new ArrayList<>();
        LocalTime cursor = start;

        while (!cursor.plusMinutes(10).isAfter(end)) {
            LocalTime slotStart = cursor;
            LocalTime slotEnd = cursor.plusMinutes(10);

            boolean overlaps = existingSlots.stream().anyMatch(existing ->
                    existing.getStartTime().isBefore(slotEnd) && existing.getEndTime().isAfter(slotStart)
            );

            if (!overlaps) {
                generatedSlots.add(AvailabilitySlot.builder()
                        .doctorId(doctorId)
                        .availableDate(date)
                        .startTime(slotStart)
                        .endTime(slotEnd)
                        .booked(false)
                        .expired(false)
                        .slotStatus(SlotExpirationService.STATUS_AVAILABLE)
                        .expiredAt(null)
                        .build());
            }

            cursor = slotEnd;
        }

        if (generatedSlots.isEmpty()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "All 10-minute slots in this time range already exist or overlap."));
        }

        List<AvailabilitySlot> savedSlots = slotRepository.saveAll(generatedSlots);
        return ResponseEntity.status(HttpStatus.CREATED).body(savedSlots);
    }

    // 6. Get active, unbooked, non-expired slots (used by both Patient booking and Doctor open slots view)
    @GetMapping({"/{doctorId}/slots", "/{doctorId}/slots/available"})
    public ResponseEntity<List<AvailabilitySlot>> getAvailableSlots(@PathVariable Long doctorId) {
        slotExpirationService.expireOverdueUnbookedSlots();
        return ResponseEntity.ok(
                slotRepository.findByDoctorIdAndBookedFalseAndExpiredFalseOrderByAvailableDateAscStartTimeAsc(doctorId)
        );
    }

    // 6B. Audit Endpoint: Recorded Expired Unbooked Slots
    @GetMapping("/{doctorId}/slots/expired")
    public ResponseEntity<List<AvailabilitySlot>> getExpiredUnbookedSlots(@PathVariable Long doctorId) {
        slotExpirationService.expireOverdueUnbookedSlots();
        return ResponseEntity.ok(
                slotRepository.findByDoctorIdAndExpiredTrueOrderByAvailableDateDescStartTimeDesc(doctorId)
        );
    }

    // 7. Inter-Service Endpoint (Called by Appointment Service to lock/release a slot)
    @PutMapping("/slots/{slotId}/book")
    public ResponseEntity<?> markSlotBooked(
            @PathVariable Long slotId,
            @RequestParam(defaultValue = "true") boolean booked) {

        return slotRepository.findById(slotId)
                .map(slot -> {
                    if (booked) {
                        if (slot.isBooked()) {
                            return ResponseEntity.status(HttpStatus.CONFLICT)
                                    .body(Map.of("message", "Slot is already booked"));
                        }
                        if (slot.isExpired() || slotExpirationService.isDatePassed(slot)) {
                            slotExpirationService.markExpiredUnbooked(slot);
                            slotRepository.save(slot);
                            return ResponseEntity.status(HttpStatus.GONE)
                                    .body(Map.of("message", "This time slot has expired and cannot be booked."));
                        }
                        slot.setBooked(true);
                        slot.setExpired(false);
                        slot.setSlotStatus(SlotExpirationService.STATUS_BOOKED);
                        slot.setExpiredAt(null);
                    } else {
                        if (slotExpirationService.isDatePassed(slot)) {
                            slotExpirationService.markExpiredUnbooked(slot);
                        } else {
                            slot.setBooked(false);
                            slot.setExpired(false);
                            slot.setSlotStatus(SlotExpirationService.STATUS_AVAILABLE);
                            slot.setExpiredAt(null);
                        }
                    }

                    return ResponseEntity.ok(slotRepository.save(slot));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // 8. Doctor issues digital prescription
    @PostMapping("/prescriptions")
    public ResponseEntity<Prescription> issuePrescription(@RequestBody Prescription prescription) {
        prescription.setIssuedAt(LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(prescriptionRepository.save(prescription));
    }

    // 9. View prescriptions for a patient
    @GetMapping("/prescriptions/patient/{patientId}")
    public ResponseEntity<List<Prescription>> getPatientPrescriptions(@PathVariable Long patientId) {
        return ResponseEntity.ok(prescriptionRepository.findByPatientIdOrderByIssuedAtDesc(patientId));
    }
}