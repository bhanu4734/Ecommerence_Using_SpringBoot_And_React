package com.ecommerce.repository;

import com.ecommerce.entity.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {
    @EntityGraph(attributePaths = {"user"})
    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = {"user"})
    List<Order> findAllByOrderByCreatedAtDesc();

    long countByUserId(Long userId);

    @EntityGraph(attributePaths = {"user"})
    Page<Order> findAllBy(Pageable pageable);

    @EntityGraph(attributePaths = {"user"})
    Page<Order> findByStatus(Order.OrderStatus status, Pageable pageable);

    @Query("SELECT o.status, COUNT(o) FROM Order o GROUP BY o.status")
    List<Object[]> countByStatus();

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o WHERE o.status <> :excluded")
    BigDecimal totalRevenue(@Param("excluded") Order.OrderStatus excluded);

    /** Rows of [createdAt, totalAmount] for non-cancelled orders since the given time. */
    @Query("SELECT o.createdAt, o.totalAmount FROM Order o WHERE o.status <> :excluded AND o.createdAt >= :since")
    List<Object[]> revenueRowsSince(@Param("since") LocalDateTime since, @Param("excluded") Order.OrderStatus excluded);
}
