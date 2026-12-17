package com.ecommerce.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class ProductRequest {
    @NotBlank(message = "Product name is required")
    @Size(max = 255, message = "Product name is too long")
    private String name;

    @Size(max = 5000, message = "Description is too long")
    private String description;

    @NotNull(message = "Price is required")
    @DecimalMin(value = "0.01", message = "Price must be greater than 0")
    @Digits(integer = 8, fraction = 2, message = "Price must have at most 8 digits and 2 decimals")
    private BigDecimal price;

    @Min(value = 0, message = "Stock quantity cannot be negative")
    @Max(value = 1_000_000, message = "Stock quantity is too large")
    private Integer stockQuantity;

    @Size(max = 1000, message = "Image URL is too long")
    private String imageUrl;

    @Size(max = 255, message = "Brand is too long")
    private String brand;

    @NotNull(message = "Category is required")
    private Long categoryId;

    private Boolean active;
}
