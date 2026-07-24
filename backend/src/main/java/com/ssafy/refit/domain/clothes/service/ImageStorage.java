package com.ssafy.refit.domain.clothes.service;

/**
 * 이미지 저장소의 공통 계약입니다.
 * 운영 환경은 S3 구현을, 로컬 환경은 외부 호출이 없는 구현을 사용합니다.
 */
public interface ImageStorage {
    String upload(byte[] bytes, String pathPrefix, String ext);

    String[] uploadWithThumbnail(byte[] mainBytes, byte[] thumbnailBytes, String pathPrefix, String ext);

    void deleteByUrl(String url);

    String moveByUrl(String oldUrl, String newPathPrefix);
}
