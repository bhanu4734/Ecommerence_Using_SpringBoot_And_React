package com.ecommerce.dto.response;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record DashboardStatsResponse(
        long activeProducts,
        long lowStockProducts,
        long categories,
        long customers,
        long newCustomers30d,
        long orders,
        BigDecimal revenue,
        BigDecimal averageOrderValue,
        Map<String, Long> ordersByStatus,
        List<MonthRevenue> revenueByMonth,
        List<TopProduct> topProducts,
        List<OrderResponse> recentOrders) {

    public record MonthRevenue(String month, BigDecimal revenue, long orders) {}

    public record TopProduct(Long productId, String name, long unitsSold, BigDecimal revenue) {}
}
