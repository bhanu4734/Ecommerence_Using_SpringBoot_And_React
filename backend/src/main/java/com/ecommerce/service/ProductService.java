package com.ecommerce.service;

import com.ecommerce.dto.request.ProductRequest;
import com.ecommerce.dto.response.ProductResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface ProductService {
    ProductResponse createProduct(ProductRequest request);
    ProductResponse getProductById(Long id, boolean includeInactive);
    Page<ProductResponse> searchProducts(ProductFilter filter, Pageable pageable);

    /** Search criteria; null fields are ignored. */
    record ProductFilter(String keyword, Long categoryId, java.math.BigDecimal minPrice, java.math.BigDecimal maxPrice,
                         boolean inStockOnly, boolean includeInactive) {}
    ProductResponse updateProduct(Long id, ProductRequest request);
    /** Deletes the product, or deactivates it when it appears on past orders. Returns true if hard-deleted. */
    boolean deleteProduct(Long id);
}
