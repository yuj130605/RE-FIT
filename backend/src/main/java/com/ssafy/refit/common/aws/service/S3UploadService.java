//package com.ssafy.refit.common.aws.service;
//
//import lombok.Value;
//import org.springframework.stereotype.Service;
//import software.amazon.awssdk.services.s3.S3Client;
//import software.amazon.awssdk.services.s3.model.GetObjectRequest;
//import software.amazon.awssdk.services.s3.presigner.S3Presigner;
//import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
//
//import java.time.Duration;
//
//@Service
//public class S3UploadService {
//    private final S3Client s3;
//    private final S3Presigner presigner;
//    private final String bucket;
//    private final String prefix;
//
//    public S3UploadService(
//            S3Client s3,
//            S3Presigner presigner,
//            @Value("${app.s3.bucket}") String bucket,
//            @Value("${app.s3.prefix}") String prefix
//    ) {
//        this.s3 = s3;
//        this.presigner = presigner;
//        this.bucket = bucket;
//        this.prefix = prefix.endsWith("/") ? prefix : prefix + "/";
//    }
//
//    // upload(...)는 그대로
//
//    public String presignedGetUrl(String key, Duration expiresIn) {
//        GetObjectRequest getReq = GetObjectRequest.builder()
//                .bucket(bucket)
//                .key(key)
//                .build();
//
//        GetObjectPresignRequest presignReq = GetObjectPresignRequest.builder()
//                .signatureDuration(expiresIn)
//                .getObjectRequest(getReq)
//                .build();
//
//        return presigner.presignGetObject(presignReq).url().toString();
//    }
//}
