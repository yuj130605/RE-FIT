package com.ssafy.refit.domain.clothes.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@Service
public class ImageStorageServiceImpl implements ImageStorageService {
    // application.yml에 있는 설정값을 주입, 설정이 없으면 기본값: /tmp/uploads
    @Value("${app.upload-dir:/tmp/uploads}")
    private String uploadDir;

    @Override
    public String upload(byte[] bytes, String pathPrefix, String ext) {
        try {
            // 파일명 랜덤 생성
            String filename = UUID.randomUUID() + "." + ext;
            // 저장할 디렉터리 생성 -> 이미 있으면 생성 X
            Path dir = Paths.get(uploadDir, pathPrefix);
            Files.createDirectories(dir);

            // 파일 저장
            Path target = dir.resolve(filename);
            Files.write(target, bytes);

            // 이미지 접근용 URL 반환
            return "/uploads/" + pathPrefix + "/" + filename;
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "이미지 업로드에 실패했습니다.");
        }
    }

    private String getExt(String name) {
        if (name == null) return null;
        int idx = name.lastIndexOf('.');
        if (idx < 0) return null;
        return name.substring(idx + 1).toLowerCase();
    }
}