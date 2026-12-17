package com.ecommerce.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class OrderRequest {
    @NotBlank(message = "Shipping address is required")
    @Size(max = 255, message = "Shipping address is too long")
    private String shippingAddress;

    @NotBlank(message = "Payment method is required")
    @Pattern(regexp = "(?i)CREDIT_CARD|DEBIT_CARD|UPI|NET_BANKING|COD", message = "Invalid payment method")
    private String paymentMethod;
}
