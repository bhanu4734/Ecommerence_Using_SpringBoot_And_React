package com.ecommerce.service;

import com.ecommerce.dto.request.OrderRequest;
import com.ecommerce.dto.response.OrderResponse;
import com.ecommerce.security.AuthenticatedUser;

import java.util.List;

public interface OrderService {
    OrderResponse placeOrder(Long userId, OrderRequest request);
    OrderResponse getOrderById(Long id, AuthenticatedUser requester);
    List<OrderResponse> getOrdersByUserId(Long userId);
    com.ecommerce.dto.response.PageResponse<OrderResponse> getAllOrders(String status, org.springframework.data.domain.Pageable pageable);
    OrderResponse updateOrderStatus(Long id, String status);
    OrderResponse cancelOrder(Long id, AuthenticatedUser requester);
}
