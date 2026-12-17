package com.ecommerce.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class PaymentRequest {
    @NotNull(message = "Order ID is required")
    private Long orderId;

    @NotBlank(message = "Payment method is required")
    @Pattern(regexp = "(?i)CREDIT_CARD|DEBIT_CARD|UPI|NET_BANKING|COD", message = "Invalid payment method")
    private String method;
}
