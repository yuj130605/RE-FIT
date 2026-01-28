package com.ssafy.refit.domain.metadata.controller;

import com.ssafy.refit.domain.metadata.dto.CategoryResponse;
import com.ssafy.refit.domain.metadata.dto.StyleOrBodyTypeResponse;
import com.ssafy.refit.domain.metadata.service.MetadataService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/metadata")
@RequiredArgsConstructor
public class MetadataController {

    private final MetadataService metadataService;

    @GetMapping("/body-types")
    public ResponseEntity<List<StyleOrBodyTypeResponse>> getAllBodyTypes() {
        return ResponseEntity.ok(metadataService.getAllBodyTypes());
    }

    @GetMapping("/styles")
    public ResponseEntity<List<StyleOrBodyTypeResponse>> getAllStyles() {
        return ResponseEntity.ok(metadataService.getAllStyles());
    }

    @GetMapping("/categories")
    public ResponseEntity<List<CategoryResponse>> getAllCategories() {
        return ResponseEntity.ok(metadataService.getAllCategories());
    }
}
