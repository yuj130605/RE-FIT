package com.ssafy.refit.domain.clothes.service;

public interface ImageStorageService {
    String upload(byte[] bytes, String pathPrefix, String ext);

    /**
     * 원본 이미지와 썸네일을 함께 업로드합니다.
     * 썸네일은 원본 파일명에 _thumbnail 접미사가 붙습니다.
     *
     * @param mainBytes      원본 이미지 bytes
     * @param thumbnailBytes 썸네일 이미지 bytes
     * @param pathPrefix     저장 경로 (예: clothes/123/main)
     * @param ext            파일 확장자 (예: webp)
     * @return String[2] - [0]: 원본 URL, [1]: 썸네일 URL
     */
    String[] uploadWithThumbnail(byte[] mainBytes, byte[] thumbnailBytes, String pathPrefix, String ext);

    void deleteByUrl(String url);

    String moveByUrl(String oldUrl, String newPathPrefix);
}
