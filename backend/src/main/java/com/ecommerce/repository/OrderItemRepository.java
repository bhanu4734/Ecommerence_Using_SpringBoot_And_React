package com.ecommerce.repository;

import com.ecommerce.entity.OrderItem;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
    boolean existsByProductId(Long productId);

    /** Rows of [productId, productName, unitsSold, revenue] for non-cancelled orders, best sellers first. */
    @Query("SELECT oi.product.id, oi.product.name, SUM(oi.quantity), SUM(oi.unitPrice * oi.quantity) FROM OrderItem oi "
            + "WHERE oi.order.status <> :excluded "
            + "GROUP BY oi.product.id, oi.product.name ORDER BY SUM(oi.quantity) DESC")
    List<Object[]> topSellers(@org.springframework.data.repository.query.Param("excluded") com.ecommerce.entity.Order.OrderStatus excluded, Pageable pageable);
}
