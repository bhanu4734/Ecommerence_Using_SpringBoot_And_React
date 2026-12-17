package com.ecommerce.service.impl;

import com.ecommerce.dto.request.ProductRequest;
import com.ecommerce.dto.response.ProductResponse;
import com.ecommerce.entity.Category;
import com.ecommerce.entity.Product;
import com.ecommerce.exception.ResourceNotFoundException;
import com.ecommerce.repository.CartItemRepository;
import com.ecommerce.repository.CategoryRepository;
import com.ecommerce.repository.OrderItemRepository;
import com.ecommerce.repository.ProductRepository;
import com.ecommerce.service.ProductService;
import com.ecommerce.service.mapper.EntityMapper;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

import static com.ecommerce.service.impl.AuthServiceImpl.blankToNull;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final CartItemRepository cartItemRepository;
    private final OrderItemRepository orderItemRepository;
    private final EntityMapper mapper;

    @Override
    public ProductResponse createProduct(ProductRequest request) {
        Product product = new Product();
        apply(product, request);
        return mapper.toProduct(productRepository.save(product));
    }

    @Override
    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id, boolean includeInactive) {
        Product product = productRepository.findById(id)
                .filter(p -> includeInactive || Boolean.TRUE.equals(p.getActive()))
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
        return mapper.toProduct(product);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ProductResponse> searchProducts(ProductFilter f, Pageable pageable) {
        String kw = f.keyword() == null ? "" : f.keyword().trim().toLowerCase();
        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (!f.includeInactive()) predicates.add(cb.isTrue(root.get("active")));
            if (f.categoryId() != null) predicates.add(cb.equal(root.get("category").get("id"), f.categoryId()));
            if (f.minPrice() != null) predicates.add(cb.greaterThanOrEqualTo(root.get("price"), f.minPrice()));
            if (f.maxPrice() != null) predicates.add(cb.lessThanOrEqualTo(root.get("price"), f.maxPrice()));
            if (f.inStockOnly()) predicates.add(cb.greaterThan(root.get("stockQuantity"), 0));
            if (!kw.isEmpty()) {
                String pattern = "%" + kw.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern, '\\'),
                        cb.like(cb.lower(root.get("brand")), pattern, '\\'),
                        cb.like(cb.lower(root.get("description")), pattern, '\\')));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
        return productRepository.findAll(spec, pageable).map(mapper::toProduct);
    }

    @Override
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
        apply(product, request);
        return mapper.toProduct(productRepository.save(product));
    }

    @Override
    public boolean deleteProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
        cartItemRepository.deleteByProductId(id);
        if (orderItemRepository.existsByProductId(id)) {
            // Keep the row so past orders still resolve; just hide it from the shop.
            product = productRepository.findById(id).orElseThrow();
            product.setActive(false);
            productRepository.save(product);
            log.info("Product {} is on past orders; deactivated instead of deleted", id);
            return false;
        }
        productRepository.deleteById(id);
        return true;
    }

    private void apply(Product product, ProductRequest request) {
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category", request.getCategoryId()));
        product.setName(request.getName().trim());
        product.setDescription(blankToNull(request.getDescription()));
        product.setPrice(request.getPrice());
        product.setStockQuantity(request.getStockQuantity() == null ? 0 : request.getStockQuantity());
        product.setImageUrl(blankToNull(request.getImageUrl()));
        product.setBrand(blankToNull(request.getBrand()));
        product.setActive(request.getActive() == null || request.getActive());
        product.setCategory(category);
    }
}
