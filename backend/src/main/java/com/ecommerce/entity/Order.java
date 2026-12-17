package com.ecommerce.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<OrderItem> items = new ArrayList<>();

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal totalAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private OrderStatus status = OrderStatus.PENDING;

    @Column
    private String shippingAddress;

    @OneToOne(mappedBy = "order", cascade = CascadeType.ALL)
    private Payment payment;

    @CreationTimestamp
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    public enum OrderStatus {
        PENDING, CONFIRMED, PROCESSING, SHIPPED, DELIVERED, CANCELLED;

        /** Valid lifecycle transitions; DELIVERED and CANCELLED are final. */
        public java.util.Set<OrderStatus> allowedNext() {
            return switch (this) {
                case PENDING -> java.util.EnumSet.of(CONFIRMED, PROCESSING, CANCELLED);
                case CONFIRMED -> java.util.EnumSet.of(PROCESSING, SHIPPED, CANCELLED);
                case PROCESSING -> java.util.EnumSet.of(SHIPPED, CANCELLED);
                case SHIPPED -> java.util.EnumSet.of(DELIVERED);
                case DELIVERED, CANCELLED -> java.util.EnumSet.noneOf(OrderStatus.class);
            };
        }

        /** Customers may cancel only before the order is being processed. */
        public boolean isCustomerCancellable() {
            return this == PENDING || this == CONFIRMED;
        }
    }
}
