package com.ssafy.refit.domain.user.repository;

import com.ssafy.refit.domain.user.entity.UserPreferenceStyle;
import com.ssafy.refit.domain.user.entity.UserPreferenceStyleId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserPreferenceStyleRepository extends JpaRepository<UserPreferenceStyle, UserPreferenceStyleId> {
    List<UserPreferenceStyle> findByIdUserId(Integer userId);
}
