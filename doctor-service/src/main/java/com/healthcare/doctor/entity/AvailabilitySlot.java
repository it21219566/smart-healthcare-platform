package com.healthcare.doctor.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Entity
@Table(name = "availability_slots")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AvailabilitySlot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long doctorId;

    @Column(nullable = false)
    private LocalDate availableDate;

    @Column(nullable = false)
    private LocalTime startTime;

    @Column(nullable = false)
    private LocalTime endTime;

    @Column(name = "is_booked", nullable = false)
    @Builder.Default
    private boolean booked = false;

    @Column(nullable = false, columnDefinition = "boolean default false")
    @Builder.Default
    private boolean expired = false;

    @Column(name = "slot_status", length = 30)
    @Builder.Default
    private String slotStatus = "AVAILABLE"; // AVAILABLE | BOOKED | EXPIRED_UNBOOKED

    private LocalDateTime expiredAt;
}