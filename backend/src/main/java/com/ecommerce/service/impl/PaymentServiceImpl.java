package com.ecommerce.service.impl;

import com.ecommerce.dto.request.PaymentRequest;
import com.ecommerce.dto.response.PaymentResponse;
import com.ecommerce.entity.Order;
import com.ecommerce.entity.Payment;
import com.ecommerce.exception.BusinessException;
import com.ecommerce.exception.ResourceNotFoundException;
import com.ecommerce.repository.OrderRepository;
import com.ecommerce.repository.PaymentRepository;
import com.ecommerce.security.AuthenticatedUser;
import com.ecommerce.service.PaymentService;
import com.ecommerce.service.mapper.EntityMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final EntityMapper mapper;

    /** Pays for an order that has no payment yet (orders placed through POST /api/orders already have one). */
    @Override
    public PaymentResponse processPayment(PaymentRequest request, AuthenticatedUser requester) {
        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order", request.getOrderId()));
        checkAccess(order, requester);
        if (order.getStatus() == Order.OrderStatus.CANCELLED) throw new BusinessException("Order is cancelled");
        if (paymentRepository.findByOrderId(order.getId()).isPresent()) {
            throw new BusinessException("Payment already exists for order: " + order.getId());
        }
        Payment.PaymentMethod method = OrderServiceImpl.parseMethod(request.getMethod());
        Payment payment = Payment.builder()
                .order(order)
                .amount(order.getTotalAmount())
                .method(method)
                .status(method == Payment.PaymentMethod.COD ? Payment.PaymentStatus.PENDING : Payment.PaymentStatus.COMPLETED)
                .transactionId("TXN-" + UUID.randomUUID().toString().substring(0, 13).toUpperCase())
                .build();
        order.setPayment(payment);
        if (order.getStatus() == Order.OrderStatus.PENDING) order.setStatus(Order.OrderStatus.CONFIRMED);
        Payment saved = paymentRepository.save(payment);
        log.info("Payment {} recorded for order {}", saved.getId(), order.getId());
        return mapper.toPayment(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentResponse getPaymentById(Long id) {
        return mapper.toPayment(paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment", id)));
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentResponse getPaymentByOrderId(Long orderId, AuthenticatedUser requester) {
        Payment payment = paymentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found for order: " + orderId));
        checkAccess(payment.getOrder(), requester);
        return mapper.toPayment(payment);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentResponse> getAllPayments() {
        return paymentRepository.findAll().stream().map(mapper::toPayment).toList();
    }

    @Override
    public PaymentResponse updatePaymentStatus(Long id, String status) {
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment", id));
        try {
            payment.setStatus(Payment.PaymentStatus.valueOf(status.trim().toUpperCase()));
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new BusinessException("Invalid payment status: " + status);
        }
        return mapper.toPayment(paymentRepository.save(payment));
    }

    private static void checkAccess(Order order, AuthenticatedUser requester) {
        if (!requester.isAdmin() && !order.getUser().getId().equals(requester.id())) {
            throw new AccessDeniedException("Not your order");
        }
    }
}
