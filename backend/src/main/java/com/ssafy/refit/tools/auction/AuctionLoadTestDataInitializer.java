package com.ssafy.refit.tools.auction;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.ssafy.refit.domain.auction.dto.AuctionCacheDto;
import io.lettuce.core.RedisClient;
import io.lettuce.core.codec.ByteArrayCodec;
import io.lettuce.core.api.StatefulRedisConnection;
import io.lettuce.core.api.sync.RedisCommands;
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer;

import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * 로컬 부하테스트용 경매 데이터를 초기화하는 독립 실행 도구다.
 *
 * 이 클래스는 실제 경매 비즈니스 로직을 바꾸지 않는다.
 * 부하테스트를 시작하기 전에 특정 clothesId를 "진행 중인 경매" 상태로 만들고,
 * DB와 Redis의 기준 상태를 서로 맞추는 역할만 한다.
 */
public class AuctionLoadTestDataInitializer {

    private static final int DEFAULT_CLOTHES_ID = 270412;
    private static final int DEFAULT_INITIAL_BIDDER_ID = 2;
    private static final int DEFAULT_INITIAL_BID = 10000;
    private static final int DEFAULT_DURATION_HOURS = 24;

    public static void main(String[] args) throws Exception {
        Config config = Config.from(args);
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime endAt = config.endAt == null
                ? now.plusHours(config.durationHours)
                : OffsetDateTime.parse(config.endAt).toLocalDateTime();

        if (!endAt.isAfter(now)) {
            throw new IllegalArgumentException("auction end time must be after now: " + endAt);
        }

        try (Connection connection = DriverManager.getConnection(
                config.dbUrl,
                config.dbUsername,
                config.dbPassword)) {
            connection.setAutoCommit(false);
            try {
                TargetAuction target = findTargetAuction(connection, config.clothesId);
                if (target == null) {
                    throw new IllegalArgumentException("sales_infos row not found for clothesId=" + config.clothesId);
                }
                ensureUserExists(connection, config.initialBidderId);

                resetAuctionRows(connection, target.salesInfoId, config.initialBidderId, config.initialBid, endAt);
                connection.commit();

                resetRedis(config, config.clothesId, config.initialBidderId, config.initialBid, now, endAt);

                System.out.println("Auction load-test data initialized.");
                System.out.println("clothesId=" + config.clothesId);
                System.out.println("salesInfoId=" + target.salesInfoId);
                System.out.println("ownerId=" + target.ownerId);
                System.out.println("initialBidderId=" + config.initialBidderId);
                System.out.println("initialBid=" + config.initialBid);
                System.out.println("auctionEndAt=" + endAt);
                System.out.println("redis=" + config.redisHost + ":" + config.redisPort);
            } catch (Exception e) {
                connection.rollback();
                throw e;
            }
        }
    }

    private static TargetAuction findTargetAuction(Connection connection, int clothesId) throws Exception {
        try (PreparedStatement statement = connection.prepareStatement("""
                SELECT si.sales_info_id, c.owner_id
                FROM sales_infos si
                JOIN clothes c ON c.clothes_id = si.clothes_id
                WHERE si.clothes_id = ?
                """)) {
            statement.setInt(1, clothesId);
            try (ResultSet rs = statement.executeQuery()) {
                if (!rs.next()) {
                    return null;
                }
                TargetAuction target = new TargetAuction();
                target.salesInfoId = rs.getInt("sales_info_id");
                target.ownerId = rs.getInt("owner_id");
                return target;
            }
        }
    }

    private static void ensureUserExists(Connection connection, int userId) throws Exception {
        try (PreparedStatement statement = connection.prepareStatement("""
                SELECT COUNT(*)
                FROM users
                WHERE user_id = ?
                """)) {
            statement.setInt(1, userId);
            try (ResultSet rs = statement.executeQuery()) {
                rs.next();
                if (rs.getInt(1) == 0) {
                    throw new IllegalArgumentException("initial bidder user not found: userId=" + userId);
                }
            }
        }
    }

    private static void resetAuctionRows(
            Connection connection,
            int salesInfoId,
            int bidderId,
            int initialBid,
            LocalDateTime endAt) throws Exception {

        try (PreparedStatement deleteBids = connection.prepareStatement("""
                DELETE FROM bids
                WHERE sales_info_id = ?
                """)) {
            deleteBids.setInt(1, salesInfoId);
            deleteBids.executeUpdate();
        }

        try (PreparedStatement updateSalesInfo = connection.prepareStatement("""
                UPDATE sales_infos
                SET is_bidding = 1,
                    current_bid = ?,
                    minimum_bid = ?,
                    bid_count = 1,
                    auction_end_at = ?
                WHERE sales_info_id = ?
                """)) {
            updateSalesInfo.setInt(1, initialBid);
            updateSalesInfo.setInt(2, initialBid);
            updateSalesInfo.setTimestamp(3, Timestamp.valueOf(endAt));
            updateSalesInfo.setInt(4, salesInfoId);
            updateSalesInfo.executeUpdate();
        }

        try (PreparedStatement insertBid = connection.prepareStatement("""
                INSERT INTO bids (sales_info_id, bidder_id, bid_price)
                VALUES (?, ?, ?)
                """)) {
            insertBid.setInt(1, salesInfoId);
            insertBid.setInt(2, bidderId);
            insertBid.setInt(3, initialBid);
            insertBid.executeUpdate();
        }
    }

    private static void resetRedis(
            Config config,
            int clothesId,
            int bidderId,
            int initialBid,
            LocalDateTime now,
            LocalDateTime endAt) {

        String currentKey = "auction:" + clothesId + ":current";
        String rankingKey = "auction:" + clothesId + ":bids";
        long ttlSeconds = Math.max(3600, Duration.between(now, endAt).plusHours(1).toSeconds());

        ObjectMapper objectMapper = new ObjectMapper();
        objectMapper.registerModule(new JavaTimeModule());
        objectMapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        objectMapper.activateDefaultTyping(
                objectMapper.getPolymorphicTypeValidator(),
                ObjectMapper.DefaultTyping.NON_FINAL);

        GenericJackson2JsonRedisSerializer serializer = new GenericJackson2JsonRedisSerializer(objectMapper);
        AuctionCacheDto cacheDto = AuctionCacheDto.builder()
                .currentBid(initialBid)
                .bidCount(1)
                .lastUpdatedAt(now)
                .auctionEndAt(endAt)
                .build();

        byte[] currentValue = serializer.serialize(cacheDto);
        byte[] rankingMember = serializer.serialize(bidderId + ":" + initialBid + ":" + (System.currentTimeMillis() / 1000));

        RedisClient client = RedisClient.create("redis://" + config.redisHost + ":" + config.redisPort);
        try (StatefulRedisConnection<byte[], byte[]> connection = client.connect(new ByteArrayCodec())) {
            RedisCommands<byte[], byte[]> commands = connection.sync();
            byte[] currentKeyBytes = currentKey.getBytes(StandardCharsets.UTF_8);
            byte[] rankingKeyBytes = rankingKey.getBytes(StandardCharsets.UTF_8);

            commands.del(currentKeyBytes);
            commands.del(rankingKeyBytes);
            String setResult = commands.setex(currentKeyBytes, ttlSeconds, currentValue);
            Long zaddResult = commands.zadd(rankingKeyBytes, initialBid, rankingMember);
            commands.expire(rankingKeyBytes, ttlSeconds);
            Long currentExists = commands.exists(currentKeyBytes);
            Long rankingExists = commands.exists(rankingKeyBytes);
            System.out.println("redisCurrentSet=" + setResult + ", exists=" + currentExists);
            System.out.println("redisRankingAdded=" + zaddResult + ", exists=" + rankingExists);
        } finally {
            client.shutdown();
        }
    }

    static class TargetAuction {
        int salesInfoId;
        int ownerId;
    }

    static class Config {
        int clothesId;
        int initialBidderId;
        int initialBid;
        int durationHours;
        String endAt;
        String dbUrl;
        String dbUsername;
        String dbPassword;
        String redisHost;
        int redisPort;

        static Config from(String[] args) {
            Map<String, String> options = parseArgs(args);
            Config config = new Config();
            config.clothesId = Integer.parseInt(value(options, "clothes-id",
                    env("AUCTION_INIT_CLOTHES_ID", String.valueOf(DEFAULT_CLOTHES_ID))));
            config.initialBidderId = Integer.parseInt(value(options, "bidder-id",
                    env("AUCTION_INIT_BIDDER_ID", String.valueOf(DEFAULT_INITIAL_BIDDER_ID))));
            config.initialBid = Integer.parseInt(value(options, "initial-bid",
                    env("AUCTION_INIT_INITIAL_BID", String.valueOf(DEFAULT_INITIAL_BID))));
            config.durationHours = Integer.parseInt(value(options, "duration-hours",
                    env("AUCTION_INIT_DURATION_HOURS", String.valueOf(DEFAULT_DURATION_HOURS))));
            config.endAt = value(options, "end-at", env("AUCTION_INIT_END_AT", null));
            config.dbUrl = env("DB_URL", env("AUCTION_VERIFY_DB_URL", null));
            config.dbUsername = env("DB_USERNAME", env("AUCTION_VERIFY_DB_USERNAME", null));
            config.dbPassword = env("DB_PASSWORD", env("AUCTION_VERIFY_DB_PASSWORD", ""));
            config.redisHost = env("REDIS_HOST", env("AUCTION_VERIFY_REDIS_HOST", "localhost"));
            config.redisPort = Integer.parseInt(env("REDIS_PORT", env("AUCTION_VERIFY_REDIS_PORT", "6379")));

            if (config.dbUrl == null || config.dbUrl.isBlank()) {
                throw new IllegalArgumentException("DB_URL or AUCTION_VERIFY_DB_URL is required.");
            }
            if (config.dbUsername == null || config.dbUsername.isBlank()) {
                throw new IllegalArgumentException("DB_USERNAME or AUCTION_VERIFY_DB_USERNAME is required.");
            }
            return config;
        }

        private static Map<String, String> parseArgs(String[] args) {
            Map<String, String> options = new HashMap<>();
            for (int i = 0; i < args.length; i++) {
                String arg = args[i];
                if (!arg.startsWith("--")) {
                    continue;
                }
                String key = arg.substring(2);
                String value = "true";
                int equals = key.indexOf('=');
                if (equals >= 0) {
                    value = key.substring(equals + 1);
                    key = key.substring(0, equals);
                } else if (i + 1 < args.length && !args[i + 1].startsWith("--")) {
                    value = args[++i];
                }
                options.put(key, value);
            }
            return options;
        }

        private static String value(Map<String, String> options, String key, String defaultValue) {
            return options.getOrDefault(key, defaultValue);
        }

        private static String env(String key, String defaultValue) {
            String value = System.getenv(key);
            return value == null || value.isBlank() ? defaultValue : value;
        }
    }
}
