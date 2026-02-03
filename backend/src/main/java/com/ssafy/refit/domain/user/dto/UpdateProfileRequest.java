package com.ssafy.refit.domain.user.dto;

import com.ssafy.refit.domain.user.entity.Gender;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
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

    @Size(min = 2, max = 10, message = "닉네임은 2자 이상 10자 이하여야 합니다.")
    private String nickname;

    private Gender gender;

    @DecimalMin(value = "100.0", message = "키는 100cm 이상이어야 합니다.")
    @DecimalMax(value = "300.0", message = "키는 300cm 이하여야 합니다.")
    private Float height;

    @DecimalMin(value = "30.0", message = "몸무게는 30kg 이상이어야 합니다.")
    @DecimalMax(value = "300.0", message = "몸무게는 300kg 이하여야 합니다.")
    private Float weight;

    private Short bodyTypeId;
}
