package com.ecommerce.service.impl;

import com.ecommerce.dto.request.OrderRequest;
import com.ecommerce.dto.response.OrderResponse;
import com.ecommerce.entity.*;
import com.ecommerce.exception.BusinessException;
import com.ecommerce.exception.ResourceNotFoundException;
import com.ecommerce.repository.CartRepository;
import com.ecommerce.repository.OrderRepository;
import com.ecommerce.repository.ProductRepository;
import com.ecommerce.repository.UserRepository;
import com.ecommerce.security.AuthenticatedUser;
import com.ecommerce.service.OrderService;
import com.ecommerce.service.mapper.EntityMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final EntityMapper mapper;

    @Override
    public OrderResponse placeOrder(Long userId, OrderRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        Cart cart = cartRepository.findByUserId(userId)
                .orElseThrow(() -> new BusinessException("Cart is empty"));
        if (cart.getItems().isEmpty()) throw new BusinessException("Cart is empty");

        Payment.PaymentMethod method = parseMethod(request.getPaymentMethod());
        Order order = Order.builder()
                .user(user)
                .shippingAddress(request.getShippingAddress().trim())
                .status(Order.OrderStatus.CONFIRMED)
                .build();

        List<OrderItem> items = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        for (CartItem cartItem : cart.getItems()) {
            Product product = cartItem.getProduct();
            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new BusinessException(product.getName() + " is no longer available. Remove it from your cart.");
            }
            // Conditional UPDATE: fails cleanly instead of overselling when two orders race for the last units.
            if (productRepository.decrementStock(product.getId(), cartItem.getQuantity()) == 0) {
                throw new BusinessException("Insufficient stock for " + product.getName());
            }
            BigDecimal unitPrice = product.getPrice();
            total = total.add(unitPrice.multiply(BigDecimal.valueOf(cartItem.getQuantity())));
            items.add(OrderItem.builder()
                    .order(order).product(product).quantity(cartItem.getQuantity()).unitPrice(unitPrice).build());
        }
        order.setItems(items);
        order.setTotalAmount(total);

        // Payment is created in the same transaction so an order never exists without one.
        // No real gateway is integrated: online methods are recorded as paid, COD stays pending until delivery.
        order.setPayment(Payment.builder()
                .order(order)
                .amount(total)
                .method(method)
                .status(method == Payment.PaymentMethod.COD ? Payment.PaymentStatus.PENDING : Payment.PaymentStatus.COMPLETED)
                .transactionId("TXN-" + UUID.randomUUID().toString().substring(0, 13).toUpperCase())
                .build());

        Order saved = orderRepository.save(order);
        cart.getItems().clear();
        cart.recalculateTotal();
        log.info("Order {} placed by user {} for {}", saved.getId(), userId, total);
        return mapper.toOrder(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderResponse getOrderById(Long id, AuthenticatedUser requester) {
        return mapper.toOrder(findAccessibleOrder(id, requester));
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> getOrdersByUserId(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId).stream().map(mapper::toOrder).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public com.ecommerce.dto.response.PageResponse<OrderResponse> getAllOrders(String status, org.springframework.data.domain.Pageable pageable) {
        if (status == null || status.isBlank() || status.equalsIgnoreCase("ALL")) {
            return com.ecommerce.dto.response.PageResponse.of(orderRepository.findAllBy(pageable).map(mapper::toOrder));
        }
        Order.OrderStatus s;
        try {
            s = Order.OrderStatus.valueOf(status.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException("Invalid order status: " + status);
        }
        return com.ecommerce.dto.response.PageResponse.of(orderRepository.findByStatus(s, pageable).map(mapper::toOrder));
    }

    @Override
    public OrderResponse updateOrderStatus(Long id, String status) {
        Order order = findOrder(id);
        Order.OrderStatus target;
        try {
            target = Order.OrderStatus.valueOf(status.trim().toUpperCase());
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new BusinessException("Invalid order status: " + status);
        }
        if (target == order.getStatus()) return mapper.toOrder(order);
        if (!order.getStatus().allowedNext().contains(target)) {
            throw new BusinessException("Cannot change order from " + order.getStatus() + " to " + target);
        }
        applyStatus(order, target);
        return mapper.toOrder(orderRepository.save(order));
    }

    @Override
    public OrderResponse cancelOrder(Long id, AuthenticatedUser requester) {
        Order order = findAccessibleOrder(id, requester);
        boolean allowed = requester.isAdmin()
                ? order.getStatus().allowedNext().contains(Order.OrderStatus.CANCELLED)
                : order.getStatus().isCustomerCancellable();
        if (!allowed) throw new BusinessException("Order can no longer be cancelled (status: " + order.getStatus() + ")");
        applyStatus(order, Order.OrderStatus.CANCELLED);
        return mapper.toOrder(orderRepository.save(order));
    }

    private void applyStatus(Order order, Order.OrderStatus target) {
        Payment payment = order.getPayment();
        if (target == Order.OrderStatus.CANCELLED) {
            order.getItems().forEach(i -> productRepository.incrementStock(i.getProduct().getId(), i.getQuantity()));
            if (payment != null) {
                payment.setStatus(payment.getStatus() == Payment.PaymentStatus.COMPLETED
                        ? Payment.PaymentStatus.REFUNDED : Payment.PaymentStatus.FAILED);
            }
        } else if (target == Order.OrderStatus.DELIVERED && payment != null
                && payment.getMethod() == Payment.PaymentMethod.COD
                && payment.getStatus() == Payment.PaymentStatus.PENDING) {
            payment.setStatus(Payment.PaymentStatus.COMPLETED); // cash collected on delivery
        }
        order.setStatus(target);
        log.info("Order {} -> {}", order.getId(), target);
    }

    private Order findAccessibleOrder(Long id, AuthenticatedUser requester) {
        Order order = findOrder(id);
        if (!requester.isAdmin() && !order.getUser().getId().equals(requester.id())) {
            throw new AccessDeniedException("Not your order");
        }
        return order;
    }

    private Order findOrder(Long id) {
        return orderRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Order", id));
    }

    static Payment.PaymentMethod parseMethod(String method) {
        try {
            return Payment.PaymentMethod.valueOf(method.trim().toUpperCase());
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new BusinessException("Invalid payment method: " + method);
        }
    }
}
