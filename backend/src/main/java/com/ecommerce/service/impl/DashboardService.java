package com.ecommerce.service.impl;

import com.ecommerce.dto.response.DashboardStatsResponse;
import com.ecommerce.dto.response.DashboardStatsResponse.MonthRevenue;
import com.ecommerce.dto.response.DashboardStatsResponse.TopProduct;
import com.ecommerce.entity.Order;
import com.ecommerce.entity.User;
import com.ecommerce.repository.*;
import com.ecommerce.service.mapper.EntityMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

/** Aggregates computed in the database, so the admin dashboard stays fast however many orders exist. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    private static final int LOW_STOCK = 5;
    private static final DateTimeFormatter MONTH = DateTimeFormatter.ofPattern("MMM yy", Locale.ENGLISH);

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final EntityMapper mapper;

    public DashboardStatsResponse stats() {
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (Order.OrderStatus s : Order.OrderStatus.values()) byStatus.put(s.name(), 0L);
        orderRepository.countByStatus().forEach(r -> byStatus.put(((Order.OrderStatus) r[0]).name(), (Long) r[1]));
        long orders = byStatus.values().stream().mapToLong(Long::longValue).sum();
        long billable = orders - byStatus.get(Order.OrderStatus.CANCELLED.name());

        BigDecimal revenue = orderRepository.totalRevenue(Order.OrderStatus.CANCELLED);
        BigDecimal aov = billable == 0 ? BigDecimal.ZERO : revenue.divide(BigDecimal.valueOf(billable), 0, RoundingMode.HALF_UP);

        // Last 12 calendar months, oldest first, including empty months.
        YearMonth current = YearMonth.now();
        Map<YearMonth, BigDecimal[]> months = new LinkedHashMap<>();
        for (int i = 11; i >= 0; i--) months.put(current.minusMonths(i), new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
        LocalDateTime since = current.minusMonths(11).atDay(1).atStartOfDay();
        for (Object[] row : orderRepository.revenueRowsSince(since, Order.OrderStatus.CANCELLED)) {
            BigDecimal[] bucket = months.get(YearMonth.from((LocalDateTime) row[0]));
            if (bucket != null) {
                bucket[0] = bucket[0].add((BigDecimal) row[1]);
                bucket[1] = bucket[1].add(BigDecimal.ONE);
            }
        }
        List<MonthRevenue> revenueByMonth = months.entrySet().stream()
                .map(e -> new MonthRevenue(e.getKey().format(MONTH), e.getValue()[0], e.getValue()[1].longValue()))
                .toList();

        List<TopProduct> top = orderItemRepository.topSellers(Order.OrderStatus.CANCELLED, PageRequest.of(0, 5)).stream()
                .map(r -> new TopProduct((Long) r[0], (String) r[1], ((Number) r[2]).longValue(), (BigDecimal) r[3]))
                .toList();

        var recent = orderRepository.findAllBy(PageRequest.of(0, 6, Sort.by("createdAt").descending()))
                .map(mapper::toOrder).getContent();

        return new DashboardStatsResponse(
                productRepository.countByActiveTrue(),
                productRepository.countByActiveTrueAndStockQuantityLessThanEqual(LOW_STOCK),
                categoryRepository.count(),
                userRepository.countByRole(User.Role.CUSTOMER),
                userRepository.countByRoleAndCreatedAtAfter(User.Role.CUSTOMER, LocalDateTime.now().minusDays(30)),
                orders, revenue, aov, byStatus, revenueByMonth, top, recent);
    }
}
