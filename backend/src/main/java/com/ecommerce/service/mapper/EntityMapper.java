package com.ecommerce.service.mapper;

import com.ecommerce.dto.response.*;
import com.ecommerce.entity.*;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

/** Central entity -> DTO mapping. Must be called inside a transaction (lazy associations are read). */
@Component
public class EntityMapper {

    public UserResponse toUser(User u) {
        UserResponse r = new UserResponse();
        r.setId(u.getId());
        r.setName(u.getName());
        r.setEmail(u.getEmail());
        r.setPhone(u.getPhone());
        r.setAddress(u.getAddress());
        r.setRole(u.getRole().name());
        r.setCreatedAt(u.getCreatedAt());
        return r;
    }

    public ProductResponse toProduct(Product p) {
        ProductResponse r = new ProductResponse();
        r.setId(p.getId());
        r.setName(p.getName());
        r.setDescription(p.getDescription());
        r.setPrice(p.getPrice());
        r.setStockQuantity(p.getStockQuantity());
        r.setImageUrl(p.getImageUrl());
        r.setBrand(p.getBrand());
        r.setActive(p.getActive());
        r.setCategoryId(p.getCategory().getId());
        r.setCategoryName(p.getCategory().getName());
        r.setCreatedAt(p.getCreatedAt());
        r.setUpdatedAt(p.getUpdatedAt());
        return r;
    }

    public CategoryResponse toCategory(Category c, long activeProductCount) {
        CategoryResponse r = new CategoryResponse();
        r.setId(c.getId());
        r.setName(c.getName());
        r.setDescription(c.getDescription());
        r.setImageUrl(c.getImageUrl());
        r.setProductCount(activeProductCount);
        return r;
    }

    public CartResponse toCart(Cart cart) {
        CartResponse r = new CartResponse();
        r.setId(cart.getId());
        r.setUserId(cart.getUser().getId());
        List<CartItemResponse> items = cart.getItems().stream().map(item -> {
            Product p = item.getProduct();
            CartItemResponse ir = new CartItemResponse();
            ir.setId(item.getId());
            ir.setProductId(p.getId());
            ir.setProductName(p.getName());
            ir.setProductImage(p.getImageUrl());
            ir.setCategoryName(p.getCategory().getName());
            ir.setUnitPrice(p.getPrice());
            ir.setQuantity(item.getQuantity());
            ir.setSubtotal(p.getPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
            ir.setAvailableStock(p.getStockQuantity());
            ir.setAvailable(Boolean.TRUE.equals(p.getActive()) && p.getStockQuantity() >= item.getQuantity());
            return ir;
        }).toList();
        r.setItems(items);
        r.setTotalAmount(items.stream().map(CartItemResponse::getSubtotal).reduce(BigDecimal.ZERO, BigDecimal::add));
        r.setItemCount(items.stream().mapToInt(CartItemResponse::getQuantity).sum());
        return r;
    }

    public OrderResponse toOrder(Order o) {
        OrderResponse r = new OrderResponse();
        r.setId(o.getId());
        r.setUserId(o.getUser().getId());
        r.setUserName(o.getUser().getName());
        r.setUserEmail(o.getUser().getEmail());
        r.setTotalAmount(o.getTotalAmount());
        r.setStatus(o.getStatus().name());
        r.setShippingAddress(o.getShippingAddress());
        r.setCreatedAt(o.getCreatedAt());
        r.setUpdatedAt(o.getUpdatedAt());
        r.setAllowedNextStatuses(o.getStatus().allowedNext().stream().map(Enum::name).toList());
        r.setCancellable(o.getStatus().isCustomerCancellable());
        if (o.getPayment() != null) {
            r.setPaymentMethod(o.getPayment().getMethod().name());
            r.setPaymentStatus(o.getPayment().getStatus().name());
        }
        r.setItems(o.getItems().stream().map(item -> {
            OrderItemResponse ir = new OrderItemResponse();
            ir.setId(item.getId());
            ir.setProductId(item.getProduct().getId());
            ir.setProductName(item.getProduct().getName());
            ir.setProductImage(item.getProduct().getImageUrl());
            ir.setCategoryName(item.getProduct().getCategory().getName());
            ir.setQuantity(item.getQuantity());
            ir.setUnitPrice(item.getUnitPrice());
            ir.setSubtotal(item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
            return ir;
        }).toList());
        return r;
    }

    public PaymentResponse toPayment(Payment p) {
        PaymentResponse r = new PaymentResponse();
        r.setId(p.getId());
        r.setOrderId(p.getOrder().getId());
        r.setAmount(p.getAmount());
        r.setStatus(p.getStatus().name());
        r.setMethod(p.getMethod().name());
        r.setTransactionId(p.getTransactionId());
        r.setCreatedAt(p.getCreatedAt());
        return r;
    }
}
