package com.ssafy.refit;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

/**
 * 경량 단위 테스트 (unit-test용)
 * DB, Redis, Mail, Security 없이 애플리케이션 기본 컨텍스트 로딩만 확인
 */
@SpringBootTest(
  classes = RefitApplication.class,
  properties = "spring.flyway.enabled=false"
)
@ActiveProfiles("test")
@Tag("unit")
class RefitApplicationContextSmokeTest {
  @MockitoBean
  JavaMailSender javaMailSender;

  @Test
  void contextLoads() { }
}

