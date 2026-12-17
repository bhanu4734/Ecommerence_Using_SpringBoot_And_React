package com.ecommerce.service;

import com.ecommerce.dto.request.PaymentRequest;
import com.ecommerce.dto.response.PaymentResponse;
import com.ecommerce.security.AuthenticatedUser;

import java.util.List;

public interface PaymentService {
    PaymentResponse processPayment(PaymentRequest request, AuthenticatedUser requester);
    PaymentResponse getPaymentById(Long id);
    PaymentResponse getPaymentByOrderId(Long orderId, AuthenticatedUser requester);
    List<PaymentResponse> getAllPayments();
    PaymentResponse updatePaymentStatus(Long id, String status);
}
