package com.healthcare.doctor.service;

import com.healthcare.doctor.entity.AvailabilitySlot;
import com.healthcare.doctor.repository.AvailabilitySlotRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class SlotExpirationService {

    public static final String STATUS_AVAILABLE = "AVAILABLE";
    public static final String STATUS_BOOKED = "BOOKED";
    public static final String STATUS_EXPIRED_UNBOOKED = "EXPIRED_UNBOOKED";

    private final AvailabilitySlotRepository slotRepository;

    @Value("${app.timezone:Asia/Colombo}")
    private String appTimezone;

    public LocalDate today() {
        return LocalDate.now(ZoneId.of(appTimezone));
    }

    public LocalDateTime now() {
        return LocalDateTime.now(ZoneId.of(appTimezone));
    }

    public boolean isDatePassed(AvailabilitySlot slot) {
        return slot.getAvailableDate() != null && slot.getAvailableDate().isBefore(today());
    }

    public void markExpiredUnbooked(AvailabilitySlot slot) {
        slot.setBooked(false);
        slot.setExpired(true);
        slot.setSlotStatus(STATUS_EXPIRED_UNBOOKED);
        slot.setExpiredAt(now());
    }

    @EventListener(ApplicationReadyEvent.class)
    @Scheduled(fixedDelay = 60000)
    @Transactional
    public int expireOverdueUnbookedSlots() {
        List<AvailabilitySlot> overdue = slotRepository.findOverdueUnbookedSlots(today());
        if (overdue.isEmpty()) {
            return 0;
        }

        LocalDateTime timestamp = now();
        for (AvailabilitySlot slot : overdue) {
            slot.setExpired(true);
            slot.setSlotStatus(STATUS_EXPIRED_UNBOOKED);
            slot.setExpiredAt(timestamp);
        }

        slotRepository.saveAll(overdue);
        log.info("Expired {} overdue unbooked slot(s) as {}", overdue.size(), STATUS_EXPIRED_UNBOOKED);
        return overdue.size();
    }
}