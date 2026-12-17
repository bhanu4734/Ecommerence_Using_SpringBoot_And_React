package com.ecommerce.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class CategoryRequest {
    @NotBlank(message = "Category name is required")
    @Size(max = 100, message = "Category name is too long")
    private String name;

    @Size(max = 2000, message = "Description is too long")
    private String description;

    @Size(max = 1000, message = "Image URL is too long")
    private String imageUrl;
}
