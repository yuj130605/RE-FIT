package com.ssafy.refit.domain.clothes.service;

public interface ImageStorageService {
    String upload(byte[] bytes, String pathPrefix, String ext);

    void deleteByUrl(String url);

    String moveByUrl(String oldUrl, String newPathPrefix);
}
