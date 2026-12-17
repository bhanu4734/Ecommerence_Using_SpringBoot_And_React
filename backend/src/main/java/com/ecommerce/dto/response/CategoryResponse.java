package com.ecommerce.dto.response;

import lombok.Data;

@Data
public class CategoryResponse {
    private Long id;
    private String name;
    private String description;
    private String imageUrl;
    /** Number of active (visible) products in this category. */
    private long productCount;
}
