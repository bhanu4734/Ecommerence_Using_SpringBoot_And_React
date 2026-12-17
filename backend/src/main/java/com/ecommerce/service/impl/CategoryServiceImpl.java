package com.ecommerce.service.impl;

import com.ecommerce.dto.request.CategoryRequest;
import com.ecommerce.dto.response.CategoryResponse;
import com.ecommerce.entity.Category;
import com.ecommerce.exception.BusinessException;
import com.ecommerce.exception.ResourceNotFoundException;
import com.ecommerce.repository.CategoryRepository;
import com.ecommerce.repository.ProductRepository;
import com.ecommerce.service.CategoryService;
import com.ecommerce.service.mapper.EntityMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static com.ecommerce.service.impl.AuthServiceImpl.blankToNull;

@Service
@RequiredArgsConstructor
@Transactional
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final EntityMapper mapper;

    @Override
    public CategoryResponse createCategory(CategoryRequest request) {
        String name = request.getName().trim();
        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new BusinessException("Category already exists: " + name);
        }
        Category category = categoryRepository.save(Category.builder()
                .name(name)
                .description(blankToNull(request.getDescription()))
                .imageUrl(blankToNull(request.getImageUrl()))
                .build());
        return mapper.toCategory(category, 0);
    }

    @Override
    @Transactional(readOnly = true)
    public CategoryResponse getCategoryById(Long id) {
        Category c = findCategory(id);
        return mapper.toCategory(c, productRepository.countActiveByCategoryId(id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<CategoryResponse> getAllCategories() {
        Map<Long, Long> counts = productRepository.countActiveByCategory().stream()
                .collect(Collectors.toMap(row -> (Long) row[0], row -> (Long) row[1]));
        return categoryRepository.findAllByOrderByNameAsc().stream()
                .map(c -> mapper.toCategory(c, counts.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    @Override
    public CategoryResponse updateCategory(Long id, CategoryRequest request) {
        Category cat = findCategory(id);
        String name = request.getName().trim();
        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new BusinessException("Category already exists: " + name);
        }
        cat.setName(name);
        cat.setDescription(blankToNull(request.getDescription()));
        cat.setImageUrl(blankToNull(request.getImageUrl()));
        return mapper.toCategory(categoryRepository.save(cat), productRepository.countActiveByCategoryId(id));
    }

    @Override
    public void deleteCategory(Long id) {
        Category cat = findCategory(id);
        if (productRepository.existsByCategoryId(id)) {
            throw new BusinessException("Category '" + cat.getName()
                    + "' still has products (including inactive ones). Move or delete them first.");
        }
        categoryRepository.delete(cat);
    }

    private Category findCategory(Long id) {
        return categoryRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Category", id));
    }
}
