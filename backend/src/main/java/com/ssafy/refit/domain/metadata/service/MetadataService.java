package com.ssafy.refit.domain.metadata.service;

import com.ssafy.refit.domain.metadata.dto.CategoryResponse;
import com.ssafy.refit.domain.metadata.dto.StyleOrBodyTypeResponse;
import com.ssafy.refit.domain.metadata.entity.BodyType;
import com.ssafy.refit.domain.metadata.entity.Category;
import com.ssafy.refit.domain.metadata.entity.Style;
import com.ssafy.refit.domain.metadata.repository.BodyTypeRepository;
import com.ssafy.refit.domain.metadata.repository.CategoryRepository;
import com.ssafy.refit.domain.metadata.repository.StyleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MetadataService {

    private final BodyTypeRepository bodyTypeRepository;
    private final StyleRepository styleRepository;
    private final CategoryRepository categoryRepository;

    public List<StyleOrBodyTypeResponse> getAllBodyTypes() {
        return bodyTypeRepository.findAll().stream()
                .sorted(Comparator.comparing(BodyType::getBodyTypeId))
                .map(entity -> StyleOrBodyTypeResponse.of(entity.getBodyTypeId(), entity.getBodyType()))
                .collect(Collectors.toList());
    }

    public List<StyleOrBodyTypeResponse> getAllStyles() {
        return styleRepository.findAll().stream()
                .sorted(Comparator.comparing(Style::getStyleId))
                .map(entity -> StyleOrBodyTypeResponse.of(entity.getStyleId(), entity.getStyle()))
                .collect(Collectors.toList());
    }

    public List<CategoryResponse> getAllCategories() {
        List<Category> categories = categoryRepository.findAll();

        return categories.stream()
                .filter(category -> category.getParent() == null) // 루트 카테고리만
                .sorted(Comparator.comparing(Category::getCategoryId))
                .map(root -> convertToCategoryDto(root, categories))
                .collect(Collectors.toList());
    }

    // 하위 카테고리 담아서 DTO로 변환
    private CategoryResponse convertToCategoryDto(Category category, List<Category> allCategories) {
        List<CategoryResponse> children = allCategories.stream()
                .filter(c -> c.getParent() != null && c.getParent().getCategoryId().equals(category.getCategoryId()))
                .sorted(Comparator.comparing(Category::getCategoryId))
                .map(child -> convertToCategoryDto(child, allCategories))
                .collect(Collectors.toList());

        return CategoryResponse.of(
                category.getCategoryId(),
                category.getCategory(),
                children
        );
    }
}
