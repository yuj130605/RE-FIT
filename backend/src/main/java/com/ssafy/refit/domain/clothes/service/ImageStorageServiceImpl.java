package com.ssafy.refit.domain.clothes.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
@Slf4j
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

    @Override
    public void deleteByUrl(String url) {
        // url을 실제 파일 경로로 변환
        Path p = urlToPath(url);
        try {
            // 파일이 있으면 삭제
            Files.deleteIfExists(p);
        } catch (IOException e) {
            log.warn(e.getMessage());
        }
    }

    @Override
    public String moveByUrl(String oldUrl, String newPathPrefix) {
        // 기존 파일 위치 찾기
        Path oldPath = urlToPath(oldUrl);

        // 기존 파일명 유지
        String filename = oldPath.getFileName().toString();
        // 이동할 디렉터리 생성
        Path newDir = Paths.get(uploadDir, newPathPrefix);
        Path newPath = newDir.resolve(filename);

        try {
            Files.createDirectories(newDir);
            // 파일 이동
            Files.move(oldPath, newPath, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "이미지 파일 이동에 실패했습니다.");
        }

        // 새 URL 반환
        return "/uploads/" + newPathPrefix + "/" + filename;
    }

    // 웹에서 쓰는 URL → 서버 디스크 경로 변환기
    private Path urlToPath(String url) {
        // URL 검증
        if (url == null || url.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "url이 비어있습니다.");
        }

        // /uploads/ 제거
        String relative = url.startsWith("/uploads/")
                ? url.substring("/uploads/".length())
                : url;

        // 실제 파일 경로 생성
        return Paths.get(uploadDir).resolve(relative);
    }
}