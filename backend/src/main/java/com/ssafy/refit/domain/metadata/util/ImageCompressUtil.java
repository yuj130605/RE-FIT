package com.ssafy.refit.domain.metadata.util;

import com.sksamuel.scrimage.ImmutableImage;
import com.sksamuel.scrimage.webp.WebpWriter;
import net.coobird.thumbnailator.Thumbnails;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

public class ImageCompressUtil {
    // originalBytes : 원본 이미지 파일(byte 배열), maxSizePx : 이미지의 최대 가로/세로 길이, quality :
    // 화질 (0.0 ~ 1.0)
    public static byte[] compressToJpeg(byte[] originalBytes, int maxSizePx, float quality) {
        try (ByteArrayOutputStream os = new ByteArrayOutputStream()) {
            // byte[] → 이미지로 변환
            Thumbnails.of(new java.io.ByteArrayInputStream(originalBytes))
                    .size(maxSizePx, maxSizePx) // 비율 유지하면서 최대 크기 제한
                    .outputFormat("jpg") // jpg로 통일
                    .outputQuality(quality) // 화질 조절
                    .toOutputStream(os);

            return os.toByteArray(); // 압축된 JPG 이미지의 byte[]
        } catch (IOException e) {
            throw new RuntimeException("이미지 압축 실패", e);
        }
    }

    /**
     * 이미지를 WebP 포맷으로 압축합니다.
     *
     * @param originalBytes 원본 이미지 bytes (jpg/png/webp 등)
     * @param maxSizePx     최대 가로/세로 (비율 유지)
     * @param quality       화질 (0.0 ~ 1.0)
     * @return WebP bytes
     */
    public static byte[] compressToWebp(byte[] originalBytes, int maxSizePx, float quality) {
        try {
            // 1) bytes -> image
            ImmutableImage image = ImmutableImage.loader()
                    .fromStream(new ByteArrayInputStream(originalBytes));

            // 2) resize
            ImmutableImage resized = resizeToFit(image, maxSizePx);

            // 3) webp encode (Scrimage 방식)
            WebpWriter writer = WebpWriter.DEFAULT
                    .withQ(Math.round(quality * 100)); // 0~100

            return resized.bytes(writer);

        } catch (IOException e) {
            throw new RuntimeException("이미지 압축 실패", e);
        }
    }

    private static ImmutableImage resizeToFit(ImmutableImage image, int maxSizePx) {
        int w = image.width;
        int h = image.height;

        if (w <= maxSizePx && h <= maxSizePx) {
            return image;
        }

        if (w >= h) {
            return image.scaleToWidth(maxSizePx);
        } else {
            return image.scaleToHeight(maxSizePx);
        }
    }
}
