package com.healthcare.doctor.repository;

import com.healthcare.doctor.entity.AvailabilitySlot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface AvailabilitySlotRepository extends JpaRepository<AvailabilitySlot, Long> {

    // Patient view: only unbooked, non-expired slots
    List<AvailabilitySlot> findByDoctorIdAndBookedFalseAndExpiredFalseOrderByAvailableDateAscStartTimeAsc(Long doctorId);

    // Doctor view: active unbooked + booked slots (hides expired unbooked slots)
    List<AvailabilitySlot> findByDoctorIdAndExpiredFalseOrderByAvailableDateAscStartTimeAsc(Long doctorId);

    // Audit/reporting view: recorded expired unbooked slots
    List<AvailabilitySlot> findByDoctorIdAndExpiredTrueOrderByAvailableDateDescStartTimeDesc(Long doctorId);

    // Overlap check when auto-slicing new 10-minute slots
    List<AvailabilitySlot> findByDoctorIdAndAvailableDateAndExpiredFalse(Long doctorId, LocalDate availableDate);

    // Batch expiration query: unbooked, non-expired slots whose date has passed
    @Query("SELECT s FROM AvailabilitySlot s " +
           "WHERE s.booked = false AND s.expired = false AND s.availableDate < :today")
    List<AvailabilitySlot> findOverdueUnbookedSlots(@Param("today") LocalDate today);
}