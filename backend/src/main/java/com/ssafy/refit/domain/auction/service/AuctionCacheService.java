package com.ssafy.refit.domain.auction.service;

import com.ssafy.refit.domain.auction.dto.AuctionCacheDto;
import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import com.ssafy.refit.domain.clothes.repository.SalesInfoRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.concurrent.TimeUnit;

import static java.time.Duration.between;

/**
 * 경매 캐싱 전담 서비스
 * 
 * 이 서비스는 Redis를 사용하여 경매 정보를 캐싱합니다.
 * DB 조회 없이 빠르게 입찰 정보를 제공하여 성능을 향상시킵니다.
 * 
 * <주요 기능>
 * 1. 입찰 정보 캐시 조회
 * 2. 입찰 정보 캐시 업데이트
 * 3. 캐시 무효화 (경매 종료 시)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuctionCacheService {

    private final RedisTemplate<String, Object> redisTemplate;
    private final SalesInfoRepository salesInfoRepository;

    /**
     * Redis 키 생성 메서드
     * 
     * 예시: clothesId=22 → "auction:22:current"
     * 
     * @param clothesId 옷 ID
     * @return Redis 키 문자열
     */
    private String getCacheKey(Integer clothesId) {
        return "auction:" + clothesId + ":current";
    }

    /**
     * Redis에서 경매 정보 조회
     * 
     * @param clothesId 옷 ID
     * @return 캐시된 경매 정보 (없으면 null)
     */
    public AuctionCacheDto getCachedAuctionInfo(Integer clothesId) {
        try {
            // Redis 키 생성
            String key = getCacheKey(clothesId);

            // Redis에서 조회 (opsForValue = String 자료구조 사용)
            Object cached = redisTemplate.opsForValue().get(key);

            if (cached == null) {
                log.debug("캐시 미스: clothesId={}", clothesId);
                return null;
            }

            log.debug("캐시 히트: clothesId={}", clothesId);
            return (AuctionCacheDto) cached;

        } catch (Exception e) {
            // Redis 장애 시에도 DB로 조회 가능하도록 로그만 남기고 null 반환
            log.error("Redis 조회 실패: clothesId={}, error={}", clothesId, e.getMessage());
            return null;
        }
    }

    /**
     * 경매 시작 시 초기 캐시 저장
     * 
     * @param clothesId    옷 ID
     * @param initialBid   초기 입찰가 (minimum_bid)
     * @param auctionEndAt 경매 종료 시각
     */
    public void initializeAuctionCache(Integer clothesId, Integer initialBid, LocalDateTime auctionEndAt) {
        try {
            String key = getCacheKey(clothesId);

            // 캐시 DTO 생성
            AuctionCacheDto cacheDto = AuctionCacheDto.builder()
                    .currentBid(initialBid) // 현재가 = 초기값
                    .bidCount(1) // 입찰 횟수 = 1
                    .lastUpdatedAt(LocalDateTime.now()) // 현재 시각
                    .auctionEndAt(auctionEndAt) // 경매 종료 시각
                    .build();

            // Redis에 저장
            // TTL 설정: 경매 종료 후 1시간 뒤 자동 삭제 (메모리 절약)
            long ttlHours = between(LocalDateTime.now(), auctionEndAt).toHours() + 1;
            redisTemplate.opsForValue().set(key, cacheDto, ttlHours, TimeUnit.HOURS);

            log.info("경매 캐시 초기화 완료: clothesId={}, initialBid={}", clothesId, initialBid);

        } catch (Exception e) {
            log.error("경매 캐시 초기화 실패: clothesId={}, error={}", clothesId, e.getMessage());
        }
    }

    /**
     * 새로운 입찰 발생 시 캐시 업데이트
     * 
     * <동작 흐름>
     * 1. 기존 캐시 조회
     * 2. 캐시가 없으면 DB에서 조회하여 캐시 생성
     * 3. currentBid와 bidCount 업데이트
     * 4. Redis에 다시 저장
     * 
     * @param clothesId   옷 ID
     * @param newBidPrice 새로운 입찰가
     */
    public void updateCachedBid(Integer clothesId, Integer newBidPrice) {
        try {
            String key = getCacheKey(clothesId);

            // 기존 캐시 조회
            AuctionCacheDto cached = getCachedAuctionInfo(clothesId);

            if (cached == null) {
                // 캐시가 없으면 DB에서 조회하여 캐시 생성
                log.warn("캐시가 없어서 DB에서 조회하여 캐시 생성: clothesId={}", clothesId);

                SalesInfo salesInfo = salesInfoRepository.findByClothes_ClothesId(clothesId)
                        .orElseThrow(() -> new IllegalStateException("판매 정보를 찾을 수 없습니다."));

                if (!Boolean.TRUE.equals(salesInfo.getIsBidding())) {
                    log.error("진행 중인 경매가 아닙니다: clothesId={}", clothesId);
                    return;
                }

                // DB 정보로 캐시 초기화
                cached = AuctionCacheDto.builder()
                        .currentBid(salesInfo.getCurrentBid())
                        .bidCount(salesInfo.getBidCount() != null ? salesInfo.getBidCount() : 0)
                        .lastUpdatedAt(LocalDateTime.now())
                        .auctionEndAt(salesInfo.getAuctionEndAt())
                        .build();

                log.info("DB에서 캐시 생성 완료: clothesId={}, currentBid={}, bidCount={}",
                        clothesId, cached.getCurrentBid(), cached.getBidCount());
            }

            // 입찰 정보 업데이트
            cached.setCurrentBid(newBidPrice); // 새로운 최고가
            cached.setBidCount(cached.getBidCount() + 1); // 입찰 횟수 +1
            cached.setLastUpdatedAt(LocalDateTime.now()); // 업데이트 시각 갱신

            // Redis에 다시 저장 (TTL 유지)
            long ttlHours = between(LocalDateTime.now(), cached.getAuctionEndAt()).toHours() + 1;
            redisTemplate.opsForValue().set(key, cached, ttlHours, TimeUnit.HOURS);

            log.info("캐시 업데이트 완료: clothesId={}, newBid={}, bidCount={}",
                    clothesId, newBidPrice, cached.getBidCount());

        } catch (Exception e) {
            log.error("캐시 업데이트 실패: clothesId={}, error={}", clothesId, e.getMessage(), e);
        }
    }

    /**
     * 경매 종료 또는 취소 시 캐시 삭제
     * 
     * @param clothesId 옷 ID
     */
    public void invalidateCache(Integer clothesId) {
        try {
            String key = getCacheKey(clothesId);

            // Redis에서 키 삭제
            Boolean deleted = redisTemplate.delete(key);

            if (Boolean.TRUE.equals(deleted)) {
                log.info("캐시 삭제 완료: clothesId={}", clothesId);
            } else {
                log.warn("캐시가 없어서 삭제 불가: clothesId={}", clothesId);
            }

        } catch (Exception e) {
            log.error("캐시 삭제 실패: clothesId={}, error={}", clothesId, e.getMessage());
        }
    }

    /**
     * 캐시 존재 여부 확인
     * 
     * @param clothesId 옷 ID
     * @return 캐시가 있으면 true, 없으면 false
     */
    public boolean isCacheExists(Integer clothesId) {
        try {
            String key = getCacheKey(clothesId);
            Boolean exists = redisTemplate.hasKey(key);
            return Boolean.TRUE.equals(exists);
        } catch (Exception e) {
            log.error("캐시 존재 확인 실패: clothesId={}, error={}", clothesId, e.getMessage());
            return false;
        }
    }

    /**
     * Sorted Set 키 생성 메서드
     * 
     * 예시: clothesId=22 → "auction:22:bids"
     * 
     * @param clothesId 옷 ID
     * @return Sorted Set 키 문자열
     */
    private String getRankingKey(Integer clothesId) {
        return "auction:" + clothesId + ":bids";
    }

    /**
     * Sorted Set에 입찰자 추가
     * 형식: "userId:bidPrice:timestamp"
     * 
     * <예시>
     * ZADD auction:22:bids 100000 "1:100000:1706400000"
     * ZADD auction:22:bids 95000 "2:95000:1706400010"
     * ZADD auction:22:bids 90000 "3:90000:1706400020"
     * 
     * @param clothesId 옷 ID
     * @param userId    입찰자 ID
     * @param bidPrice  입찰가
     */
    public void addBidToRanking(Integer clothesId, Integer userId, Integer bidPrice) {
        try {
            String key = getRankingKey(clothesId);

            // Sorted Set에 저장할 값
            long timestamp = System.currentTimeMillis() / 1000;
            String value = userId + ":" + bidPrice + ":" + timestamp;

            // Redis ZADD 명령
            // score = bidPrice (입찰가가 높을수록 순위가 높음)
            redisTemplate.opsForZSet().add(key, value, bidPrice.doubleValue());

            // TTL 설정
            AuctionCacheDto cached = getCachedAuctionInfo(clothesId);
            if (cached != null && cached.getAuctionEndAt() != null) {
                long ttlHours = between(
                        LocalDateTime.now(),
                        cached.getAuctionEndAt()).toHours() + 1;
                redisTemplate.expire(key, ttlHours, TimeUnit.HOURS);
            }

            log.info("입찰자 순위 추가 완료: clothesId={}, userId={}, bidPrice={}",
                    clothesId, userId, bidPrice);

        } catch (Exception e) {
            log.error("입찰자 순위 추가 실패: clothesId={}, error={}", clothesId, e.getMessage());
        }
    }

    /**
     * 최고가 입찰자 조회
     * 
     * <명령어>
     * ZREVRANGE auction:22:bids 0 0
     * → 1위만 가져옴 (0번째(1위)부터 0번째(1위)까지)
     * 
     * <반환값>
     * "1:100000:1706400000" → userId=1, bidPrice=100000
     * 
     * @param clothesId 옷 ID
     * @return 최고가 입찰자의 userId (없으면 null)
     */
    public Integer getTopBidder(Integer clothesId) {
        try {
            String key = getRankingKey(clothesId);

            var topBidders = redisTemplate.opsForZSet().reverseRange(key, 0, 0);

            if (topBidders == null || topBidders.isEmpty()) {
                log.debug("입찰자가 없음: clothesId={}", clothesId);
                return null;
            }

            // "userId:bidPrice:timestamp" 형태 파싱
            String topBidder = (String) topBidders.iterator().next();
            String[] parts = topBidder.split(":");
            Integer userId = Integer.parseInt(parts[0]);

            log.debug("최고가 입찰자 조회: clothesId={}, userId={}", clothesId, userId);
            return userId;

        } catch (Exception e) {
            log.error("최고가 입찰자 조회 실패: clothesId={}, error={}", clothesId, e.getMessage());
            return null;
        }
    }

    /**
     * 상위 N명 입찰자 조회 (순위 포함)
     * 
     * <명령어>
     * ZREVRANGE auction:22:bids 0 4
     * → 1위부터 5위까지
     * 
     * <반환값>
     * [
     * "1:100000:1706400000", // 1위
     * "2:95000:1706400010", // 2위
     * "3:90000:1706400020" // 3위
     * ]
     * 
     * @param clothesId 옷 ID
     * @param topN      조회할 상위 명수 (예: 5명)
     * @return 상위 N명의 userId 리스트 (순위 내림차순)
     */
    public java.util.List<Integer> getTopNBidders(Integer clothesId, int topN) {
        try {
            String key = getRankingKey(clothesId);

            var topBidders = redisTemplate.opsForZSet().reverseRange(key, 0, topN - 1);

            if (topBidders == null || topBidders.isEmpty()) {
                log.debug("입찰자가 없음: clothesId={}", clothesId);
                return java.util.Collections.emptyList();
            }

            // userId만 추출
            java.util.List<Integer> userIds = new java.util.ArrayList<>();
            for (Object obj : topBidders) {
                String bidder = (String) obj;
                String[] parts = bidder.split(":");
                userIds.add(Integer.parseInt(parts[0]));
            }

            log.debug("상위 {}명 입찰자 조회: clothesId={}, count={}", topN, clothesId, userIds.size());
            return userIds;

        } catch (Exception e) {
            log.error("상위 N명 입찰자 조회 실패: clothesId={}, error={}", clothesId, e.getMessage());
            return java.util.Collections.emptyList();
        }
    }

    /**
     * 특정 사용자의 순위 조회
     * 
     * <명령어>
     * ZREVRANK auction:22:bids "1:100000:1706400000"
     * → 0 (1위)
     * 
     * @param clothesId 옷 ID
     * @param userId    사용자 ID
     * @return 순위 (1부터 시작, 없으면 null)
     */
    public Integer getUserRank(Integer clothesId, Integer userId) {
        try {
            String key = getRankingKey(clothesId);

            // 해당 사용자의 모든 입찰 조회
            var allBidders = redisTemplate.opsForZSet().reverseRangeWithScores(key, 0, -1);

            if (allBidders == null || allBidders.isEmpty()) {
                return null;
            }

            // 사용자의 가장 높은 입찰만 찾기
            int rank = 1;
            for (var tuple : allBidders) {
                String bidder = (String) tuple.getValue();
                String[] parts = bidder.split(":");
                Integer bidderUserId = Integer.parseInt(parts[0]);

                if (bidderUserId.equals(userId)) {
                    log.debug("사용자 순위 조회: clothesId={}, userId={}, rank={}",
                            clothesId, userId, rank);
                    return rank;
                }
                rank++;
            }

            log.debug("사용자 입찰 내역 없음: clothesId={}, userId={}", clothesId, userId);
            return null;

        } catch (Exception e) {
            log.error("사용자 순위 조회 실패: clothesId={}, userId={}, error={}",
                    clothesId, userId, e.getMessage());
            return null;
        }
    }

    /**
     * 전체 입찰자 수 조회
     * 
     * @param clothesId 옷 ID
     * @return 전체 입찰자 수
     */
    public Long getTotalBidders(Integer clothesId) {
        try {
            String key = getRankingKey(clothesId);
            Long count = redisTemplate.opsForZSet().zCard(key);
            return count != null ? count : 0L;
        } catch (Exception e) {
            log.error("전체 입찰자 수 조회 실패: clothesId={}, error={}", clothesId, e.getMessage());
            return 0L;
        }
    }

    /**
     * Sorted Set 삭제 (경매 종료 시)
     * 
     * @param clothesId 옷 ID
     */
    public void clearRanking(Integer clothesId) {
        try {
            String key = getRankingKey(clothesId);
            redisTemplate.delete(key);
            log.info("입찰 순위 삭제 완료: clothesId={}", clothesId);
        } catch (Exception e) {
            log.error("입찰 순위 삭제 실패: clothesId={}, error={}", clothesId, e.getMessage());
        }
    }
}
