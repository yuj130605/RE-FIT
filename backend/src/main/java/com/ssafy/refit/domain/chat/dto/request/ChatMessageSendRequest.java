package com.ssafy.refit.domain.chat.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessageSendRequest {

    @NotNull
    private Integer roomId;

    @NotBlank
    @Size(max = 500, message = "메시지는 500자 이하여야 합니다.")
    private String message;
}
