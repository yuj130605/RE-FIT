package com.ssafy.refit.domain.fitting.controller;

import com.ssafy.refit.domain.fitting.dto.request.FittingRequest;
import com.ssafy.refit.domain.fitting.dto.response.FittingResponse;
import com.ssafy.refit.domain.fitting.service.FittingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/fittings")
public class FittingController {

    private final FittingService fittingService;

    @PostMapping(value = "/simulate", produces = "application/json")
    public ResponseEntity<FittingResponse> simulate(@AuthenticationPrincipal String userId
                                                  , @RequestBody FittingRequest request
    ) {
        Integer uId = Integer.valueOf(userId);
        return ResponseEntity.ok(
                fittingService.simulate(uId, request.getClothesIds())
        );
    }
}
