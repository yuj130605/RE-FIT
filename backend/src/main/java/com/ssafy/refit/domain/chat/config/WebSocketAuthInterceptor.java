package com.ssafy.refit.domain.chat.config;

import com.ssafy.refit.common.jwt.JwtTokenProvider;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class WebSocketAuthInterceptor implements HandshakeInterceptor {

    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;

    @Override
    public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response, WebSocketHandler wsHandler, Map<String, Object> attributes) throws Exception {
        String token = null;

        List<String> authHeaders = request.getHeaders().get("Authorization");
        if (authHeaders != null && !authHeaders.isEmpty()) {
            String bearer = authHeaders.get(0);
            if (bearer != null && bearer.startsWith("Bearer ")) {
                token = bearer.substring(7);
            }
        }

        if (token == null && request instanceof ServletServerHttpRequest) {
            HttpServletRequest servlet = ((ServletServerHttpRequest) request).getServletRequest();
            token = servlet.getParameter("access_token");
        }

        if (token != null && jwtTokenProvider.validateToken(token)) {
            try {
                String userPk = jwtTokenProvider.getUserPk(token);
                Integer userId = Integer.valueOf(userPk);
                User u = userRepository.findById(userId).orElse(null);
                if (u != null) {
                    attributes.put("userId", u.getUserId());
                    attributes.put("nickname", u.getNickname());
                }
            } catch (Exception e) {
                log.warn("Failed to resolve websocket user from token", e);
            }
        }

        return true;
    }

    @Override
    public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response, WebSocketHandler wsHandler, Exception exception) {
        // no-op
    }
}
