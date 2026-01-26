package com.ssafy.refit.domain.user.dto;

import com.ssafy.refit.domain.user.entity.Gender;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 프로필 수정 요청 DTO
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class UpdateProfileRequest {

    @Size(min = 2, max = 50, message = "닉네임은 2자 이상 50자 이하여야 합니다.")
    private String nickname;

    private Gender gender;

    @DecimalMin(value = "0.0", message = "키는 0 이상이어야 합니다.")
    @DecimalMax(value = "300.0", message = "키는 300 이하여야 합니다.")
    private Float height;

    @DecimalMin(value = "0.0", message = "몸무게는 0 이상이어야 합니다.")
    @DecimalMax(value = "500.0", message = "몸무게는 500 이하여야 합니다.")
    private Float weight;

    private Short bodyTypeId;
}
