package com.ssafy.refit.common.dto;

import java.util.List;
import org.springframework.data.domain.Page; // Spring Data import 필요

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
/**
 * 페이지네이션 반환 response
 */
public class PageResponse<T> {
    private List<T> items; // 검색된 아이템 정보
    private int currentPage; // 현재 페이지
    private int itemLimit; // 노출 아이템 수
    private long totalItems; // 검색된 아이템 수
    private int totalPages; // 총 페이지 수

    /**
     * PageResponse로 변환
     * @param page JPA의 Page 객체
     */
    public static <T> PageResponse<T> of(Page<T> page) {
        return PageResponse.<T>builder()
                .items(page.getContent())
                .currentPage(page.getNumber() + 1) // Page는 0부터 시작해서 +1
                .itemLimit(page.getSize())
                .totalItems(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .build();
    }
}