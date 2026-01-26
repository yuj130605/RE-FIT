package com.ssafy.refit;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * 유닛 테스트
 *  Java 로직만 검증
 */
@Tag("unit")
class RefitApplicationTests {

  @Test
  void applicationMainClassExists() {
    // RefitApplication 클래스가 존재하는지 확인
    assertThat(RefitApplication.class).isNotNull();
  }

  @Test
  void applicationMainClassHasMainMethod() throws NoSuchMethodException {
    // main 메서드가 존재하는지 확인
    assertThat(RefitApplication.class.getMethod("main", String[].class)).isNotNull();
  }
}

