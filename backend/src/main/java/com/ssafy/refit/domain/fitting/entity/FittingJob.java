package com.ssafy.refit.domain.fitting.entity;

import com.ssafy.refit.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * 피팅 작업 엔티티
 * 비동기 피팅 시뮬레이션 작업을 추적
 */
@Entity
@Table(name = "fitting_job")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class FittingJob {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "avatar_url", nullable = false, length = 500)
    private String avatarUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private FittingJobStatus status = FittingJobStatus.PENDING;

    @Column(name = "result_url", length = 500)
    private String resultUrl;

    @Column(name = "error_message", length = 500)
    private String errorMessage;

    @OneToMany(mappedBy = "fittingJob", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<FittingJobClothes> clothesList = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // ============================================================
    // Business Methods
    // ============================================================

    /**
     * 상태를 PROCESSING으로 변경
     */
    public void startProcessing() {
        this.status = FittingJobStatus.PROCESSING;
    }

    /**
     * 작업 완료 처리
     */
    public void complete(String resultUrl) {
        this.status = FittingJobStatus.COMPLETED;
        this.resultUrl = resultUrl;
    }

    /**
     * 작업 실패 처리
     */
    public void fail(String errorMessage) {
        this.status = FittingJobStatus.FAILED;
        this.errorMessage = errorMessage;
    }

    /**
     * 옷 추가
     */
    public void addClothes(FittingJobClothes clothes) {
        this.clothesList.add(clothes);
    }
}
