package com.ssafy.refit.domain.clothes.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.util.UUID;

/**
 * 로컬 개발 및 경매 테스트용 이미지 저장소입니다.
 * 파일을 외부 저장소에 전송하지 않고, DB 저장에 사용할 가상 URL만 생성합니다.
 */
@Service
@Slf4j
@ConditionalOnProperty(name = "app.s3.enabled", havingValue = "false")
public class LocalImageStorageService implements ImageStorage {
    private static final String LOCAL_SCHEME = "local-storage://";

    @Override
    public String upload(byte[] bytes, String pathPrefix, String ext) {
        String url = createUrl(pathPrefix, UUID.randomUUID() + "." + ext);
        log.debug("로컬 이미지 업로드 대체 처리: {} ({} bytes)", url, lengthOf(bytes));
        return url;
    }

    @Override
    public String[] uploadWithThumbnail(byte[] mainBytes, byte[] thumbnailBytes, String pathPrefix, String ext) {
        String baseFilename = UUID.randomUUID().toString();
        String mainUrl = createUrl(pathPrefix, baseFilename + "." + ext);
        String thumbnailUrl = createUrl(pathPrefix, baseFilename + "_thumbnail." + ext);
        log.debug("로컬 이미지/썸네일 업로드 대체 처리: {}, {}", mainUrl, thumbnailUrl);
        return new String[] { mainUrl, thumbnailUrl };
    }

    @Override
    public void deleteByUrl(String url) {
        log.debug("로컬 이미지 삭제 대체 처리: {}", url);
    }

    @Override
    public String moveByUrl(String oldUrl, String newPathPrefix) {
        String filename = extractFilename(oldUrl);
        String movedUrl = createUrl(newPathPrefix, filename);
        log.debug("로컬 이미지 이동 대체 처리: {} -> {}", oldUrl, movedUrl);
        return movedUrl;
    }

    private String createUrl(String pathPrefix, String filename) {
        String normalizedPath = pathPrefix == null ? "" : pathPrefix.replaceAll("^/+|/+$", "");
        return LOCAL_SCHEME + normalizedPath + "/" + filename;
    }

    private String extractFilename(String url) {
        if (url == null || url.isBlank()) {
            return UUID.randomUUID().toString();
        }
        int lastSlash = url.lastIndexOf('/');
        return lastSlash >= 0 ? url.substring(lastSlash + 1) : url;
    }

    private int lengthOf(byte[] bytes) {
        return bytes == null ? 0 : bytes.length;
    }
}
