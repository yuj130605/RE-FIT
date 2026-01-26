package com.ssafy.refit.domain.clothes.service;

import org.springframework.web.multipart.MultipartFile;

public interface ImageStorageService {
    String upload(byte[] bytes, String pathPrefix, String ext);
}
