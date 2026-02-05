package com.ssafy.refit.domain.chat.config;

import com.ssafy.refit.common.jwt.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class StompAuthChannelInterceptor implements ChannelInterceptor {

    private final JwtTokenProvider jwtTokenProvider;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {

        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

        if (accessor == null)
            return message;

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {

            String authHeader = accessor.getFirstNativeHeader("Authorization");

            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                log.error("STOMP 연결 실패 - Authorization 헤더 없음 또는 형식 오류");
                throw new IllegalArgumentException("STOMP Authorization 헤더 없음");
            }

            String token = authHeader.substring(7);

            if (!jwtTokenProvider.validateToken(token)) {
                String userId = "알 수 없음";
                try {
                    userId = jwtTokenProvider.getUserPk(token);
                } catch (Exception e) {
                    // 무시
                }
                log.error("STOMP 연결 실패 - 유효하지 않은 JWT 토큰. 사용자 ID: {}", userId);
                throw new IllegalArgumentException("JWT 유효하지 않음");
            }

            String userId = jwtTokenProvider.getUserPk(token);

            Authentication authentication = new UsernamePasswordAuthenticationToken(
                    userId,
                    null,
                    List.of(new SimpleGrantedAuthority("ROLE_USER")));

            accessor.setUser(authentication);
        }

        return message;
    }
}
