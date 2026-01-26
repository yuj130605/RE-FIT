package com.ssafy.refit.domain.clothes.service;

public interface ImageStorageService {
    String upload(byte[] bytes, String pathPrefix, String ext);
}
