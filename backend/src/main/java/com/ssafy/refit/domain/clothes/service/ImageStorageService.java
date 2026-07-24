package com.ssafy.refit.domain.clothes.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.*;

import java.util.UUID;

/**
 * AWS S3를 사용한 이미지 저장 서비스 구현 클래스입니다.
 * S3 버킷에 이미지를 업로드, 삭제, 이동하는 기능을 제공합니다.
 *
 * 주의: app.s3.enabled=true일 때만 활성화됩니다.
 * CI/테스트 환경에서는 S3가 비활성화되므로 이 Bean은 로드되지 않습니다.
 */
@Service
@Slf4j
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.s3.enabled", havingValue = "true", matchIfMissing = false)
// S3_ENABLED=false인 로컬 실행에서는 이 기존 AWS 구현이 Bean으로 등록되지 않습니다.
// 기존 S3 코드는 운영 환경 복구를 위해 삭제하지 않고 그대로 보존합니다.
public class ImageStorageService implements ImageStorage {

    private final S3Client s3Client;

    @Value("${app.s3.bucket:refit-image-bucket}")
    private String bucketName;

    @Value("${aws.cloudfront.domain:}")
    private String cloudFrontDomain;

    @Override
    public String upload(byte[] bytes, String pathPrefix, String ext) {
        try {
            // 파일명 랜덤 생성
            String filename = UUID.randomUUID() + "." + ext;
            // S3 키 생성 (경로 + 파일명)
            String s3Key = pathPrefix + "/" + filename;

            // S3에 업로드
            PutObjectRequest putRequest = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(s3Key)
                    .contentType(getContentType(ext))
                    .build();

            s3Client.putObject(putRequest, RequestBody.fromBytes(bytes));

            // CloudFront 도메인이 설정되어 있으면 CloudFront URL 반환, 아니면 S3 URL 반환
            if (cloudFrontDomain != null && !cloudFrontDomain.isBlank()) {
                return "https://" + cloudFrontDomain + "/" + s3Key;
            } else {
                return "https://" + bucketName + ".s3.ap-northeast-2.amazonaws.com/" + s3Key;
            }

        } catch (S3Exception e) {
            log.error("S3 업로드 실패: {}", e.getMessage(), e);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "이미지 업로드에 실패했습니다.");
        }
    }

    @Override
    public String[] uploadWithThumbnail(byte[] mainBytes, byte[] thumbnailBytes, String pathPrefix, String ext) {
        try {
            // 공통 파일명 생성 (UUID)
            String baseFilename = UUID.randomUUID().toString();
            String mainFilename = baseFilename + "." + ext;
            String thumbnailFilename = baseFilename + "_thumbnail." + ext;

            // S3 키 생성
            String mainKey = pathPrefix + "/" + mainFilename;
            String thumbnailKey = pathPrefix + "/" + thumbnailFilename;

            // 원본 이미지 업로드
            PutObjectRequest mainRequest = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(mainKey)
                    .contentType(getContentType(ext))
                    .build();
            s3Client.putObject(mainRequest, RequestBody.fromBytes(mainBytes));

            // 썸네일 이미지 업로드
            PutObjectRequest thumbnailRequest = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(thumbnailKey)
                    .contentType(getContentType(ext))
                    .build();
            s3Client.putObject(thumbnailRequest, RequestBody.fromBytes(thumbnailBytes));

            // URL 생성
            String baseUrl;
            if (cloudFrontDomain != null && !cloudFrontDomain.isBlank()) {
                baseUrl = "https://" + cloudFrontDomain + "/";
            } else {
                baseUrl = "https://" + bucketName + ".s3.ap-northeast-2.amazonaws.com/";
            }

            return new String[] { baseUrl + mainKey, baseUrl + thumbnailKey };

        } catch (S3Exception e) {
            log.error("S3 업로드 실패: {}", e.getMessage(), e);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "이미지 업로드에 실패했습니다.");
        }
    }

    @Override
    public void deleteByUrl(String url) {
        try {
            // URL에서 S3 키 추출
            String s3Key = extractS3Key(url);

            DeleteObjectRequest deleteRequest = DeleteObjectRequest.builder()
                    .bucket(bucketName)
                    .key(s3Key)
                    .build();

            s3Client.deleteObject(deleteRequest);
            log.info("S3 파일 삭제 완료: {}", s3Key);

        } catch (S3Exception e) {
            log.warn("S3 파일 삭제 실패: {}", e.getMessage());
        } catch (Exception e) {
            log.warn("파일 삭제 중 오류 발생: {}", e.getMessage());
        }
    }

    @Override
    public String moveByUrl(String oldUrl, String newPathPrefix) {
        try {
            // 기존 S3 키 추출
            String oldKey = extractS3Key(oldUrl);

            // 기존 파일명 추출
            String filename = oldKey.substring(oldKey.lastIndexOf('/') + 1);

            // 새 S3 키 생성
            String newKey = newPathPrefix + "/" + filename;

            // S3에서 복사
            CopyObjectRequest copyRequest = CopyObjectRequest.builder()
                    .sourceBucket(bucketName)
                    .sourceKey(oldKey)
                    .destinationBucket(bucketName)
                    .destinationKey(newKey)
                    .build();

            s3Client.copyObject(copyRequest);

            // 기존 파일 삭제
            DeleteObjectRequest deleteRequest = DeleteObjectRequest.builder()
                    .bucket(bucketName)
                    .key(oldKey)
                    .build();

            s3Client.deleteObject(deleteRequest);

            log.info("S3 파일 이동 완료: {} -> {}", oldKey, newKey);

            // 새 URL 반환
            if (cloudFrontDomain != null && !cloudFrontDomain.isBlank()) {
                return "https://" + cloudFrontDomain + "/" + newKey;
            } else {
                return "https://" + bucketName + ".s3.ap-northeast-2.amazonaws.com/" + newKey;
            }

        } catch (S3Exception e) {
            log.error("S3 파일 이동 실패: {}", e.getMessage(), e);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "이미지 파일 이동에 실패했습니다.");
        }
    }

    /**
     * URL에서 S3 키를 추출합니다.
     *
     * @param url S3 또는 CloudFront URL
     * @return S3 객체 키
     */
    private String extractS3Key(String url) {
        if (url == null || url.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "URL이 비어있습니다.");
        }

        // CloudFront URL 형식: https://cloudfront-domain/path/file.jpg
        // S3 URL 형식: https://bucket-name.s3.region.amazonaws.com/path/file.jpg

        try {
            if (url.contains(cloudFrontDomain) && cloudFrontDomain != null && !cloudFrontDomain.isBlank()) {
                // CloudFront URL에서 키 추출
                return url.substring(url.indexOf(cloudFrontDomain) + cloudFrontDomain.length() + 1);
            } else if (url.contains(".s3.") && url.contains(".amazonaws.com/")) {
                // S3 URL에서 키 추출
                return url.substring(url.indexOf(".amazonaws.com/") + ".amazonaws.com/".length());
            } else {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "잘못된 URL 형식입니다.");
            }
        } catch (Exception e) {
            log.error("S3 키 추출 실패: {}", url, e);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "URL에서 S3 키를 추출할 수 없습니다.");
        }
    }

    /**
     * 파일 확장자에 따른 Content-Type을 반환합니다.
     *
     * @param ext 파일 확장자
     * @return Content-Type
     */
    private String getContentType(String ext) {
        return switch (ext.toLowerCase()) {
            case "jpg", "jpeg" -> "image/jpeg";
            case "png" -> "image/png";
            case "webp" -> "image/webp";
            default -> "application/octet-stream";
        };
    }
}
