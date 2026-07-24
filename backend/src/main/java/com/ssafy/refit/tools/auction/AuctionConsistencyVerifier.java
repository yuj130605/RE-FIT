package com.ssafy.refit.tools.auction;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import io.lettuce.core.RedisClient;
import io.lettuce.core.ScoredValue;
import io.lettuce.core.api.StatefulRedisConnection;
import io.lettuce.core.api.sync.RedisCommands;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 경매 부하테스트가 끝난 뒤 데이터 정합성을 검증하는 독립 실행용 Java 프로그램이다.
 *
 * 중요한 점:
 * - 이 클래스는 AuctionService나 Repository를 호출하지 않는다.
 * - MySQL은 JDBC raw SQL로 직접 조회한다.
 * - Redis는 Lettuce 명령으로 직접 조회한다.
 * - 최종 조회 API는 Java HttpClient로 직접 호출한다.
 *
 * 이렇게 분리한 이유는 "서비스 코드가 계산한 결과"를 다시 믿는 것이 아니라,
 * DB 입찰 이력으로부터 기대값을 직접 계산하고 DB/Redis/API가 그 기대값과 맞는지 보려는 것이다.
 */
public class AuctionConsistencyVerifier {

    private static final ObjectMapper MAPPER = new ObjectMapper()
            .findAndRegisterModules()
            .enable(SerializationFeature.INDENT_OUTPUT);

    public static void main(String[] args) throws Exception {
        // Gradle 태스크나 명령행에서 넘어온 옵션과 환경변수를 Config로 합친다.
        Config config = Config.from(args);
        AuctionConsistencyVerifier verifier = new AuctionConsistencyVerifier(config);

        int exitCode;
        if ("snapshot".equalsIgnoreCase(config.mode)) {
            // 부하테스트 전 기준 상태를 저장하는 모드다.
            exitCode = verifier.snapshot();
        } else if ("verify".equalsIgnoreCase(config.mode)) {
            // 부하테스트 후 최종 상태를 검증하는 모드다.
            exitCode = verifier.verify();
        } else {
            throw new IllegalArgumentException("Unsupported mode: " + config.mode);
        }

        System.exit(exitCode);
    }

    private final Config config;
    private String resolvedApiToken;

    private AuctionConsistencyVerifier(Config config) {
        this.config = config;
    }

    private int snapshot() throws Exception {
        // snapshot은 "테스트 시작 전 상태"를 JSON으로 남기는 단계다.
        // 나중에 verify 단계에서 전후 입찰 이력 증가량을 계산할 때 이 값이 기준이 된다.
        State state = readState();
        Report report = new Report();
        report.mode = "snapshot";
        report.executedAt = Instant.now().toString();
        report.environment = config.safeEnvironment();
        report.target = targetFrom(state);
        report.baseline = state;

        if (!state.db.exists) {
            report.checks.add(CheckResult.fail(
                    "BASELINE_TARGET_EXISTS",
                    "sales_infos row for clothesId=" + config.clothesId,
                    "not found",
                    "The target auction must exist before load testing."));
        } else {
            report.checks.add(CheckResult.pass("BASELINE_TARGET_EXISTS", "exists", "exists"));
        }

        finalizeReport(report, config.reportPath);
        writeReport(report, config.reportPath);
        printSummary(report);
        return report.hasFailure() ? 2 : 0;
    }

    private int verify() throws Exception {
        // verify는 "부하테스트가 끝난 뒤" 실행된다.
        // 부하 전 baseline을 읽고, 현재 상태가 안정화될 때까지 기다린 뒤,
        // DB/Redis/API/k6 결과를 한꺼번에 비교한다.
        State baseline = loadBaseline(config.baselinePath);
        StableResult stableResult = waitForStableState();
        State after = stableResult.state;

        Report report = new Report();
        report.mode = "verify";
        report.executedAt = Instant.now().toString();
        report.environment = config.safeEnvironment();
        report.target = targetFrom(after);
        report.baseline = baseline;
        report.after = after;
        report.stabilization = stableResult;
        report.k6 = K6Stats.from(config.k6SummaryPath);

        if (!stableResult.stable) {
            report.checks.add(CheckResult.fail(
                    "STATE_STABILIZED",
                    config.stableSamples + " identical samples within " + config.stableTimeoutMs + "ms",
                    stableResult.samples + " samples, stable=" + stableResult.stable,
                    "DB/Redis/API state kept changing or could not be sampled in time."));
        } else {
            report.checks.add(CheckResult.pass(
                    "STATE_STABILIZED",
                    config.stableSamples + " identical samples",
                    stableResult.samples + " samples"));
        }

        // 아래 네 묶음이 실제 정합성 검증이다.
        addDbChecks(report, baseline, after);
        addK6VsDbChecks(report, baseline, after);
        addRedisChecks(report, after);
        addApiChecks(report, after);

        report.checks.add(CheckResult.skip(
                "PER_REQUEST_IDEMPOTENCY_MATCH",
                "request id persisted with each successful bid",
                "not available",
                "The current bid API does not accept or persist a load-test request id, so exact per-request success/failure matching cannot be proven without a minimal observability change."));

        if (config.forceFail) {
            report.checks.add(CheckResult.fail(
                    "FORCED_FAILURE_SMOKE_CHECK",
                    "disabled",
                    "enabled",
                    "Intentional failure used to confirm non-zero exit code handling."));
        }

        finalizeReport(report, config.reportPath);
        writeReport(report, config.reportPath);
        printSummary(report);
        return report.hasFailure() ? 2 : 0;
    }

    private State readState() throws Exception {
        // 한 번의 샘플링에서 DB, Redis, API 상태를 모두 읽어서 State 하나로 묶는다.
        // 안정화 polling도 이 State의 요약(signature)을 비교하면서 진행한다.
        State state = new State();
        state.readAt = Instant.now().toString();
        state.db = readDbState();
        state.redis = readRedisState();
        state.api = readApiState();
        return state;
    }

    private DbState readDbState() throws Exception {
        // MySQL 상태를 읽는 메서드다.
        // Spring Repository를 쓰지 않고 JDBC로 직접 SQL을 실행해서 검증 독립성을 확보한다.
        DbState db = new DbState();
        try (Connection connection = DriverManager.getConnection(config.dbUrl, config.dbUsername, config.dbPassword)) {
            // 먼저 sales_infos와 clothes를 조회해서 경매 집계 상태와 소유자 정보를 읽는다.
            try (PreparedStatement statement = connection.prepareStatement("""
                    SELECT si.sales_info_id, si.clothes_id, si.price, si.description, si.is_bidding,
                           si.current_bid, si.minimum_bid, si.bid_count, si.auction_end_at,
                           c.owner_id
                    FROM sales_infos si
                    JOIN clothes c ON c.clothes_id = si.clothes_id
                    WHERE si.clothes_id = ?
                    """)) {
                statement.setInt(1, config.clothesId);
                try (ResultSet rs = statement.executeQuery()) {
                    if (!rs.next()) {
                        db.exists = false;
                        return db;
                    }
                    db.exists = true;
                    db.salesInfoId = getInt(rs, "sales_info_id");
                    db.clothesId = getInt(rs, "clothes_id");
                    db.ownerId = getInt(rs, "owner_id");
                    db.isBidding = getBoolean(rs, "is_bidding");
                    db.currentBid = getInt(rs, "current_bid");
                    db.minimumBid = getInt(rs, "minimum_bid");
                    db.bidCount = getInt(rs, "bid_count");
                    Timestamp end = rs.getTimestamp("auction_end_at");
                    db.auctionEndAt = end == null ? null : end.toLocalDateTime().toString();
                }
            }

            // bids 테이블을 bid_id 순서로 읽는다.
            // timestamp는 동시에 찍힐 수 있으므로 처리 순서는 auto-increment PK인 bid_id를 기준으로 본다.
            db.bids = readBids(connection, db.salesInfoId);
            db.bidRows = db.bids.size();
            db.distinctBidderCount = (int) db.bids.stream().map(b -> b.bidderId).distinct().count();

            // DB 입찰 이력으로부터 "기대 최고가"와 "기대 최고 입찰자"를 직접 계산한다.
            // 이 값이 뒤에서 sales_infos, Redis, API를 비교하는 기준이 된다.
            db.maxBid = db.bids.stream().map(b -> b.bidPrice).max(Integer::compareTo).orElse(null);
            db.maxBidId = db.bids.stream().map(b -> b.bidId).max(Long::compareTo).orElse(null);
            db.topBid = db.bids.stream()
                    .max(Comparator.comparing((BidRow b) -> b.bidPrice).thenComparing(b -> -b.bidId))
                    .orElse(null);
            if (db.topBid != null) {
                db.topBidderId = db.topBid.bidderId;
                db.topBidPrice = db.topBid.bidPrice;
                db.topBidId = db.topBid.bidId;
            }
            db.firstBid = db.bids.isEmpty() ? null : db.bids.get(0);

            // 존재하지 않는 경매/사용자를 가리키는 입찰 이력이 있는지 확인하기 위한 raw SQL이다.
            db.orphanBidRows = queryLong(connection, """
                    SELECT COUNT(*)
                    FROM bids b
                    LEFT JOIN sales_infos si ON si.sales_info_id = b.sales_info_id
                    LEFT JOIN users u ON u.user_id = b.bidder_id
                    WHERE b.sales_info_id = ?
                      AND (si.sales_info_id IS NULL OR u.user_id IS NULL)
                    """, db.salesInfoId);

            // 한 경매에서 같은 입찰가가 여러 번 저장됐는지 확인한다.
            db.duplicateBidPriceGroups = queryLong(connection, """
                    SELECT COUNT(*)
                    FROM (
                      SELECT bid_price
                      FROM bids
                      WHERE sales_info_id = ?
                      GROUP BY bid_price
                      HAVING COUNT(*) > 1
                    ) x
                    """, db.salesInfoId);

            // 같은 사용자가 같은 가격으로 중복 저장된 흔적이 있는지 확인한다.
            db.duplicateBidderPriceGroups = queryLong(connection, """
                    SELECT COUNT(*)
                    FROM (
                      SELECT bidder_id, bid_price
                      FROM bids
                      WHERE sales_info_id = ?
                      GROUP BY bidder_id, bid_price
                      HAVING COUNT(*) > 1
                    ) x
                    """, db.salesInfoId);

            // 경매가 종료된 경우 trade 정보와 대조할 수 있도록 거래 row도 읽어둔다.
            db.tradeRows = readTrades(connection, config.clothesId);
        }

        // bid_id 순서로 입찰 이력을 훑으며 최소 증가액, 연속 입찰자, 가격 단위 위반을 분석한다.
        db.sequence = analyzeSequence(db.bids, null);
        return db;
    }

    private List<BidRow> readBids(Connection connection, int salesInfoId) throws SQLException {
        // 특정 sales_info_id에 연결된 모든 입찰 이력을 처리 순서대로 읽는다.
        List<BidRow> bids = new ArrayList<>();
        try (PreparedStatement statement = connection.prepareStatement("""
                SELECT bid_id, sales_info_id, bidder_id, bid_price, created_at
                FROM bids
                WHERE sales_info_id = ?
                ORDER BY bid_id ASC
                """)) {
            statement.setInt(1, salesInfoId);
            try (ResultSet rs = statement.executeQuery()) {
                while (rs.next()) {
                    BidRow bid = new BidRow();
                    bid.bidId = rs.getLong("bid_id");
                    bid.salesInfoId = rs.getInt("sales_info_id");
                    bid.bidderId = rs.getInt("bidder_id");
                    bid.bidPrice = rs.getInt("bid_price");
                    Timestamp created = rs.getTimestamp("created_at");
                    bid.createdAt = created == null ? null : created.toLocalDateTime().toString();
                    bids.add(bid);
                }
            }
        }
        return bids;
    }

    private List<TradeRow> readTrades(Connection connection, int clothesId) throws SQLException {
        // 경매 종료 후 생성된 거래 정보를 최신순으로 읽는다.
        // 현재 스케줄러가 종료된 경매의 bid history를 삭제할 수 있으므로 trade만 남을 수 있다.
        List<TradeRow> trades = new ArrayList<>();
        try (PreparedStatement statement = connection.prepareStatement("""
                SELECT trade_id, seller_id, buyer_id, price, status, clothes_id, created_at
                FROM trades
                WHERE clothes_id = ?
                ORDER BY trade_id DESC
                """)) {
            statement.setInt(1, clothesId);
            try (ResultSet rs = statement.executeQuery()) {
                while (rs.next()) {
                    TradeRow trade = new TradeRow();
                    trade.tradeId = rs.getLong("trade_id");
                    trade.sellerId = getInt(rs, "seller_id");
                    trade.buyerId = getInt(rs, "buyer_id");
                    trade.price = getInt(rs, "price");
                    trade.status = rs.getString("status");
                    trade.clothesId = getInt(rs, "clothes_id");
                    Timestamp created = rs.getTimestamp("created_at");
                    trade.createdAt = created == null ? null : created.toLocalDateTime().toString();
                    trades.add(trade);
                }
            }
        }
        return trades;
    }

    private RedisState readRedisState() {
        // Redis 상태를 읽는 메서드다.
        // 애플리케이션의 AuctionCacheService를 호출하지 않고 Redis 명령을 직접 사용한다.
        RedisState redis = new RedisState();
        redis.currentKey = "auction:" + config.clothesId + ":current";
        redis.rankingKey = "auction:" + config.clothesId + ":bids";
        String uri = "redis://" + config.redisHost + ":" + config.redisPort;
        RedisClient client = RedisClient.create(uri);
        try (StatefulRedisConnection<String, String> connection = client.connect()) {
            RedisCommands<String, String> commands = connection.sync();

            // 현재가 캐시를 읽는다.
            // 값이 없을 수도 있으므로 exists와 raw 값을 모두 보고서에 남긴다.
            redis.currentRaw = commands.get(redis.currentKey);
            redis.currentTtlSeconds = commands.ttl(redis.currentKey);
            redis.currentExists = redis.currentRaw != null;
            if (redis.currentRaw != null) {
                // RedisTemplate serializer 때문에 값이 JSON 형태일 수 있어 field 이름으로 값을 찾아낸다.
                redis.currentBid = findJsonInt(redis.currentRaw, "currentBid");
                redis.bidCount = findJsonInt(redis.currentRaw, "bidCount");
                redis.auctionEndAt = findJsonText(redis.currentRaw, "auctionEndAt");
                redis.lastUpdatedAt = findJsonText(redis.currentRaw, "lastUpdatedAt");
            }

            // 입찰 랭킹 sorted set을 높은 점수 순으로 읽는다.
            // score는 입찰가, member는 userId:bidPrice:timestamp 의미다.
            redis.rankingTtlSeconds = commands.ttl(redis.rankingKey);
            List<ScoredValue<String>> ranks = commands.zrevrangeWithScores(redis.rankingKey, 0, -1);
            redis.rankingExists = ranks != null && !ranks.isEmpty();
            redis.rankingSize = ranks == null ? 0 : ranks.size();
            if (ranks != null) {
                for (ScoredValue<String> value : ranks) {
                    RedisRankEntry entry = parseRankEntry(value);
                    redis.ranking.add(entry);
                }
            }
            redis.topRank = redis.ranking.isEmpty() ? null : redis.ranking.get(0);
        } finally {
            client.shutdown();
        }
        return redis;
    }

    private ApiState readApiState() {
        // 최종 조회 API를 직접 호출해서 사용자가 실제로 보게 되는 값을 읽는다.
        // DB/Redis와 별도로 API 응답이 최종 상태를 제대로 보여주는지 확인하기 위한 데이터다.
        ApiState api = new ApiState();
        api.url = trimTrailingSlash(config.apiBaseUrl) + "/api/clothes/" + config.clothesId;
        try {
            HttpRequest.Builder builder = HttpRequest.newBuilder()
                    .uri(URI.create(api.url))
                    .GET();
            String accessToken = resolveApiToken();
            if (accessToken != null && !accessToken.isBlank()) {
                // 조회 API도 인증이 필요하므로 token이 있으면 Authorization 헤더를 붙인다.
                builder.header("Authorization", "Bearer " + normalizeBearerToken(accessToken));
            }
            HttpResponse<String> response = HttpClient.newHttpClient()
                    .send(builder.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            api.statusCode = response.statusCode();
            api.body = response.body();
            if (response.statusCode() >= 200 && response.statusCode() < 300 && response.body() != null) {
                JsonNode node = MAPPER.readTree(response.body());
                api.currentBid = asInt(node, "currentBid");
                api.bidCount = asInt(node, "bidCount");
                api.bidderCount = asInt(node, "bidderCount");
                api.minimumBid = asInt(node, "minimumBid");
                api.isBidding = asInt(node, "is_bidding");
                api.ownerId = asInt(node, "ownerId");
            }
        } catch (Exception e) {
            api.error = e.getClass().getSimpleName() + ": " + e.getMessage();
        }
        return api;
    }

    private String resolveApiToken() throws IOException, InterruptedException {
        // API 조회에 사용할 accessToken을 준비한다.
        // 우선순위:
        // 1. 환경변수/인자로 직접 받은 token
        // 2. 이전에 로그인해서 캐시해 둔 token
        // 3. email/password로 /api/auth/login 호출
        if (config.apiToken != null && !config.apiToken.isBlank()) {
            return config.apiToken;
        }
        if (resolvedApiToken != null && !resolvedApiToken.isBlank()) {
            return resolvedApiToken;
        }
        if (config.apiEmail == null || config.apiEmail.isBlank()
                || config.apiPassword == null || config.apiPassword.isBlank()) {
            return null;
        }

        String loginUrl = trimTrailingSlash(config.apiBaseUrl) + "/api/auth/login";
        String body = MAPPER.writeValueAsString(Map.of(
                "email", config.apiEmail,
                "password", config.apiPassword));
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(loginUrl))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8))
                .build();
        HttpResponse<String> response = HttpClient.newHttpClient()
                .send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IOException("API login failed: status=" + response.statusCode());
        }

        JsonNode root = MAPPER.readTree(response.body());
        JsonNode tokenNode = root.path("accessToken");
        if (tokenNode.isMissingNode() || tokenNode.asText().isBlank()) {
            throw new IOException("API login response does not contain accessToken.");
        }
        resolvedApiToken = tokenNode.asText();
        return resolvedApiToken;
    }

    private String normalizeBearerToken(String token) {
        if (token.regionMatches(true, 0, "Bearer ", 0, 7)) {
            return token.substring(7).trim();
        }
        return token;
    }

    private StableResult waitForStableState() throws Exception {
        // 부하테스트 직후에는 DB/Redis/API 상태가 잠깐 변하는 중일 수 있다.
        // 그래서 바로 검증하지 않고, 같은 상태 signature가 여러 번 연속 관측되는지 확인한다.
        StableResult result = new StableResult();
        result.startedAt = Instant.now().toString();
        long deadline = System.currentTimeMillis() + config.stableTimeoutMs;
        String lastSignature = null;
        int sameSamples = 0;

        while (System.currentTimeMillis() <= deadline) {
            State state = readState();
            result.samples++;
            result.lastSignature = state.signature();
            if (Objects.equals(lastSignature, result.lastSignature)) {
                // 직전 샘플과 같은 상태면 안정화 카운트를 올린다.
                sameSamples++;
            } else {
                // 상태가 달라졌다면 아직 안정화되지 않은 것이므로 카운트를 다시 시작한다.
                lastSignature = result.lastSignature;
                sameSamples = 1;
            }
            result.lastConsecutiveStableSamples = sameSamples;
            result.state = state;
            if (sameSamples >= config.stableSamples) {
                result.stable = true;
                break;
            }
            Thread.sleep(config.stableIntervalMs);
        }

        result.finishedAt = Instant.now().toString();
        return result;
    }

    private void addDbChecks(Report report, State baseline, State after) {
        // DB 내부만 놓고 봤을 때 경매 상태가 일관적인지 확인한다.
        // 여기서의 기준값은 sales_infos가 아니라 bids 입찰 이력으로부터 직접 계산한 값이다.
        DbState db = after.db;
        if (!db.exists) {
            report.checks.add(CheckResult.fail("DB_TARGET_EXISTS", "exists", "not found", "No sales_infos row."));
            return;
        }

        report.checks.add(checkEquals("DB_CURRENT_BID_EQUALS_BID_HISTORY_MAX",
                db.maxBid, db.currentBid,
                "sales_infos.current_bid must match MAX(bids.bid_price)."));

        report.checks.add(checkEquals("DB_BID_COUNT_EQUALS_BID_ROWS",
                db.bidRows, db.bidCount,
                "sales_infos.bid_count must match COUNT(bids)."));

        report.checks.add(checkEquals("DB_BID_LINKS_VALID",
                0L, db.orphanBidRows,
                "Every bid must be connected to an existing sales_info and user."));

        report.checks.add(checkEquals("DB_NO_DUPLICATE_BID_PRICE",
                0L, db.duplicateBidPriceGroups,
                "Bid prices should be strictly increasing for one auction."));

        report.checks.add(checkEquals("DB_NO_DUPLICATE_BIDDER_PRICE",
                0L, db.duplicateBidderPriceGroups,
                "Same bidder and price should not be stored more than once."));

        report.checks.add(checkEquals("DB_MIN_INCREMENT_RULE",
                0, db.sequence.minimumIncreaseViolations,
                "Each bid after the first must be at least 100 higher than the previous accepted bid."));

        report.checks.add(checkEquals("DB_CONSECUTIVE_TOP_BIDDER_RULE",
                0, db.sequence.consecutiveBidderViolations,
                "The same user must not become top bidder twice in a row."));

        // 부하테스트 중 새로 들어간 bid만 가격 단위 검증 대상으로 본다.
        // 기존 seed/초기 입찰은 테스트 전에 이미 존재할 수 있기 때문이다.
        SequenceAnalysis loadOnly = analyzeSequence(db.bids, baseline.db.maxBidId);
        report.checks.add(checkEquals("DB_LOAD_TEST_BID_PRICE_UNIT_100",
                0, loadOnly.priceUnitViolations,
                "Bids accepted during the load test must use 100-unit prices."));

        // 종료된 경매는 스케줄러가 bid history를 삭제할 수 있으므로,
        // 현재 구조에서 확실히 검증 가능한 범위와 불가능한 범위를 구분해서 SKIP 처리한다.
        if (isCloseRace(report)) {
            report.checks.add(checkEquals("CLOSE_RACE_AUCTION_ENDED",
                    false, db.isBidding,
                    "The auction must be closed after the deadline scheduler runs."));
            report.checks.add(checkEquals("CLOSE_RACE_BID_HISTORY_CLEARED",
                    0, db.bidRows,
                    "The current scheduler policy deletes all bid rows after auction close."));

            long tradeDelta = db.tradeRows.size() - baseline.db.tradeRows.size();
            report.checks.add(checkEquals("CLOSE_RACE_EXACTLY_ONE_TRADE_CREATED",
                    1L, tradeDelta,
                    "Exactly one trade must be created for the closed auction."));

            TradeRow latestTrade = db.tradeRows.isEmpty() ? null : db.tradeRows.get(0);
            Integer expectedBuyerId = report.k6.winningBidderId == null
                    ? null : report.k6.winningBidderId.intValue();
            Integer expectedPrice = report.k6.winningBidPrice == null
                    ? null : report.k6.winningBidPrice.intValue();
            report.checks.add(checkEquals("CLOSE_RACE_TRADE_BUYER_EQUALS_WINNER",
                    expectedBuyerId, latestTrade == null ? null : latestTrade.buyerId,
                    "The newly created trade buyer must equal k6's last successful bidder."));
            report.checks.add(checkEquals("CLOSE_RACE_TRADE_PRICE_EQUALS_WINNING_BID",
                    expectedPrice, latestTrade == null ? null : latestTrade.price,
                    "The newly created trade price must equal k6's last successful bid price."));
        } else if (Boolean.FALSE.equals(db.isBidding)) {
            if (db.tradeRows.isEmpty()) {
                report.checks.add(CheckResult.skip("ENDED_AUCTION_WINNER_MATCH",
                        "latest auction trade buyer == final top bidder",
                        "no trade row",
                        "The auction is closed, but bid history may have been deleted by the scheduler."));
            } else {
                TradeRow latestTrade = db.tradeRows.get(0);
                report.checks.add(CheckResult.skip("ENDED_AUCTION_WINNER_MATCH",
                        "trade buyer compared to deleted bid history",
                        "buyerId=" + latestTrade.buyerId,
                        "Current scheduler deletes bid history after close; validate this before auction close."));
            }
        } else {
            report.checks.add(CheckResult.skip("ENDED_AUCTION_WINNER_MATCH",
                    "closed auction",
                    "auction still active",
                    "Winner validation applies only after the scheduler closes an auction."));
        }
    }
    private void addK6VsDbChecks(Report report, State baseline, State after) {
        K6Stats k6 = report.k6;
        if (k6 == null || !k6.loaded) {
            report.checks.add(CheckResult.skip("K6_SUCCESS_COUNT_EQUALS_DB_BID_DELTA",
                    "k6 bid_success metric",
                    "not available",
                    "Run through the provided k6 script or pass --k6-summary."));
            return;
        }

        // 일반 동시 입찰은 성공 응답 수와 DB 증가량을 비교한다.
        // close-race는 종료 스케줄러가 bid history를 삭제하므로 비교하지 않는다.
        if (!isCloseRace(report)) {
            long dbDelta = after.db.bidRows - baseline.db.bidRows;
            report.checks.add(checkEquals("K6_SUCCESS_COUNT_EQUALS_DB_BID_DELTA",
                    k6.bidSuccess, dbDelta,
                    "Successful HTTP 200 bid responses should equal the increase in DB bid rows."));
        }

        if (k6.bidSuccessAfterDeadline != null) {
            report.checks.add(checkEquals("CLOSE_RACE_NO_SUCCESS_AFTER_DEADLINE",
                    0L, k6.bidSuccessAfterDeadline,
                    "No bid may succeed after the configured auction deadline."));
        }
    }

    private boolean isCloseRace(Report report) {
        return report.k6 != null && report.k6.bidSuccessAfterDeadline != null;
    }

    private void addRedisChecks(Report report, State after) {
        // Redis 캐시는 DB 입찰 이력에서 계산한 기대값과 비교한다.
        // 단순히 Redis와 sales_infos가 같은지만 보면 둘 다 같이 틀린 경우를 잡을 수 없다.
        DbState db = after.db;
        RedisState redis = after.redis;

        // 경매가 활성 상태가 아니라면 Redis 경매 캐시가 없어도 정상일 수 있다.
        if (!Boolean.TRUE.equals(db.isBidding)) {
            if (isCloseRace(report)) {
                report.checks.add(checkEquals("CLOSE_RACE_REDIS_CURRENT_CACHE_CLEARED",
                        false, redis.currentExists,
                        "auction:{clothesId}:current must be deleted after auction close."));
                report.checks.add(checkEquals("CLOSE_RACE_REDIS_RANKING_CLEARED",
                        false, redis.rankingExists,
                        "auction:{clothesId}:bids must be deleted after auction close."));
            } else {
                report.checks.add(CheckResult.skip("REDIS_CACHE_REQUIRED_FOR_ACTIVE_AUCTION",
                        "active auction",
                        "auction not active",
                        "Redis auction cache is only required while the auction is active."));
            }
            return;
        }

        report.checks.add(checkEquals("REDIS_CURRENT_CACHE_EXISTS",
                true, redis.currentExists,
                "Active auction should have auction:{clothesId}:current."));

        if (redis.currentExists) {
            // Redis 현재가와 bidCount는 DB 입찰 이력에서 계산한 기대값과 비교한다.
            report.checks.add(checkEquals("REDIS_CURRENT_BID_EQUALS_DB_EXPECTED",
                    db.maxBid, redis.currentBid,
                    "Redis currentBid must match DB bid history max."));
            report.checks.add(checkEquals("REDIS_BID_COUNT_EQUALS_DB_BID_ROWS",
                    db.bidRows, redis.bidCount,
                    "Redis bidCount must match DB COUNT(bids)."));
        }

        report.checks.add(checkEquals("REDIS_RANKING_EXISTS",
                true, redis.rankingExists,
                "Active auction should have auction:{clothesId}:bids."));

        if (redis.rankingExists) {
            // Redis ranking size와 1위 정보를 DB 입찰 이력과 비교한다.
            report.checks.add(checkEquals("REDIS_RANKING_SIZE_EQUALS_DB_BID_ROWS",
                    db.bidRows, redis.rankingSize,
                    "Redis ZSET size must match DB COUNT(bids)."));
            if (redis.topRank != null) {
                report.checks.add(checkEquals("REDIS_TOP_PRICE_EQUALS_DB_MAX",
                        db.maxBid, redis.topRank.bidPrice,
                        "Redis top ranking score/value price must match DB max bid."));
                report.checks.add(checkEquals("REDIS_TOP_BIDDER_EQUALS_DB_TOP_BIDDER",
                        db.topBidderId, redis.topRank.userId,
                        "Redis top ranking user must match DB top bidder."));
            }
        }
    }

    private void addApiChecks(Report report, State after) {
        // 최종 조회 API가 사용자에게 보여주는 값도 DB 기대값과 맞는지 확인한다.
        // API가 Redis cache를 우선 사용할 수 있으므로, API 검증은 Redis 검증과 별도로 필요하다.
        ApiState api = after.api;
        DbState db = after.db;
        report.checks.add(checkEquals("API_DETAIL_STATUS_2XX",
                true, api.statusCode != null && api.statusCode >= 200 && api.statusCode < 300,
                "GET /api/clothes/{clothesId} must succeed."));
        if (api.statusCode == null || api.statusCode < 200 || api.statusCode >= 300) {
            return;
        }
        report.checks.add(checkEquals("API_CURRENT_BID_EQUALS_DB_EXPECTED",
                db.maxBid, api.currentBid,
                "API currentBid must match DB bid history max."));
        report.checks.add(checkEquals("API_BID_COUNT_EQUALS_DB_BID_ROWS",
                db.bidRows, api.bidCount,
                "API bidCount must match DB COUNT(bids)."));
        report.checks.add(checkEquals("API_BIDDER_COUNT_EQUALS_DB_DISTINCT_BIDDERS",
                db.distinctBidderCount, api.bidderCount,
                "API bidderCount must match COUNT(DISTINCT bidder_id)."));
    }

    private Target targetFrom(State state) {
        Target target = new Target();
        target.clothesId = config.clothesId;
        if (state != null && state.db != null && state.db.exists) {
            target.salesInfoId = state.db.salesInfoId;
            target.isBidding = state.db.isBidding;
            target.auctionEndAt = state.db.auctionEndAt;
        }
        return target;
    }

    private State loadBaseline(Path path) throws IOException {
        if (path == null) {
            State state = new State();
            state.db = new DbState();
            state.redis = new RedisState();
            state.api = new ApiState();
            return state;
        }
        JsonNode root = MAPPER.readTree(path.toFile());
        JsonNode baselineNode = root.path("baseline");
        if (baselineNode.isMissingNode() || baselineNode.isNull()) {
            throw new IllegalArgumentException("Baseline report does not contain baseline state: " + path);
        }
        return MAPPER.treeToValue(baselineNode, State.class);
    }

    private void writeReport(Report report, Path path) throws IOException {
        if (path == null) {
            return;
        }
        Files.createDirectories(path.toAbsolutePath().getParent());
        MAPPER.writeValue(path.toFile(), report);
    }

    private void finalizeReport(Report report, Path path) {
        report.overallStatus = report.hasFailure() ? "FAIL" : "PASS";
        report.reportPath = path == null ? null : path.toAbsolutePath().toString();
    }

    private void printSummary(Report report) {
        long failed = report.checks.stream().filter(c -> "FAIL".equals(c.status)).count();
        long passed = report.checks.stream().filter(c -> "PASS".equals(c.status)).count();
        long skipped = report.checks.stream().filter(c -> "SKIP".equals(c.status)).count();
        String overall = failed == 0 ? "PASS" : "FAIL";

        System.out.println();
        System.out.println("Auction consistency " + report.mode + " result: " + overall);
        System.out.println("Target clothesId=" + report.target.clothesId + ", salesInfoId=" + report.target.salesInfoId);
        if (report.k6 != null && report.k6.loaded) {
            System.out.println("k6: vus=" + report.k6.vusMax
                    + ", http_reqs=" + report.k6.httpReqs
                    + ", attempts=" + report.k6.bidAttempts
                    + ", success=" + report.k6.bidSuccess
                    + ", rejected=" + report.k6.bidBusinessRejected
                    + ", serverErrors=" + report.k6.bidServerErrors);
        }
        if (report.baseline != null && report.after != null) {
            System.out.println("DB bids: before=" + report.baseline.db.bidRows
                    + ", after=" + report.after.db.bidRows
                    + ", delta=" + (report.after.db.bidRows - report.baseline.db.bidRows));

            System.out.println("DB current bid: sales_infos.current_bid="
                    + report.after.db.currentBid
                    + ", MAX(bids.bid_price)="
                    + report.after.db.maxBid
                    + ", matches="
                    + Objects.equals(
                    report.after.db.currentBid,
                    report.after.db.maxBid
            ));
        }
        System.out.println("checks: passed=" + passed + ", failed=" + failed + ", skipped=" + skipped);
        for (CheckResult check : report.checks) {
            if ("FAIL".equals(check.status)) {
                System.out.println("FAIL " + check.name + " expected=[" + check.expected + "] actual=[" + check.actual + "]");
                if (check.details != null) {
                    System.out.println("  " + check.details);
                }
            }
        }
        if (report.reportPath != null) {
            System.out.println("report: " + report.reportPath);
        }
        System.out.println();
    }

    private static SequenceAnalysis analyzeSequence(List<BidRow> bids, Long onlyAfterBidId) {
        SequenceAnalysis analysis = new SequenceAnalysis();
        BidRow prev = null;
        for (BidRow bid : bids) {
            boolean inScope = onlyAfterBidId == null || bid.bidId > onlyAfterBidId;
            if (inScope && bid.bidPrice % 100 != 0) {
                analysis.priceUnitViolations++;
                analysis.priceUnitViolationBidIds.add(bid.bidId);
            }
            if (prev != null && (onlyAfterBidId == null || bid.bidId > onlyAfterBidId)) {
                if (bid.bidPrice < prev.bidPrice + 100) {
                    analysis.minimumIncreaseViolations++;
                    analysis.minimumIncreaseViolationBidIds.add(bid.bidId);
                }
                if (Objects.equals(bid.bidderId, prev.bidderId)) {
                    analysis.consecutiveBidderViolations++;
                    analysis.consecutiveBidderViolationBidIds.add(bid.bidId);
                }
            }
            prev = bid;
        }
        return analysis;
    }

    private static RedisRankEntry parseRankEntry(ScoredValue<String> value) {
        RedisRankEntry entry = new RedisRankEntry();
        entry.raw = value.getValue();
        entry.score = value.getScore();
        entry.normalized = normalizeRedisString(value.getValue());
        String[] parts = entry.normalized.split(":");
        if (parts.length >= 2) {
            entry.userId = parseInteger(parts[0]);
            entry.bidPrice = parseInteger(parts[1]);
        }
        return entry;
    }

    private static String normalizeRedisString(String raw) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        try {
            JsonNode node = MAPPER.readTree(trimmed);
            if (node.isTextual()) {
                return node.asText();
            }
            if (node.isArray() && node.size() >= 2 && node.get(1).isTextual()) {
                return node.get(1).asText();
            }
        } catch (Exception ignored) {
            // plain Redis value
        }
        if (trimmed.length() >= 2 && trimmed.startsWith("\"") && trimmed.endsWith("\"")) {
            return trimmed.substring(1, trimmed.length() - 1);
        }
        return trimmed;
    }

    private static Integer findJsonInt(String json, String field) {
        try {
            JsonNode node = MAPPER.readTree(json);
            Integer fromTree = findIntRecursive(node, field);
            if (fromTree != null) {
                return fromTree;
            }
        } catch (Exception ignored) {
            // fall back to regex
        }
        Matcher matcher = Pattern.compile("\"" + Pattern.quote(field) + "\"\\s*:\\s*(\\d+)").matcher(json);
        return matcher.find() ? Integer.parseInt(matcher.group(1)) : null;
    }

    private static String findJsonText(String json, String field) {
        try {
            JsonNode node = MAPPER.readTree(json);
            String fromTree = findTextRecursive(node, field);
            if (fromTree != null) {
                return fromTree;
            }
        } catch (Exception ignored) {
            // fall back to regex
        }
        Matcher matcher = Pattern.compile("\"" + Pattern.quote(field) + "\"\\s*:\\s*\"([^\"]+)\"").matcher(json);
        return matcher.find() ? matcher.group(1) : null;
    }

    private static Integer findIntRecursive(JsonNode node, String field) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (node.isObject() && node.has(field) && node.get(field).canConvertToInt()) {
            return node.get(field).asInt();
        }
        if (node.isArray()) {
            for (JsonNode child : node) {
                Integer found = findIntRecursive(child, field);
                if (found != null) {
                    return found;
                }
            }
        } else if (node.isObject()) {
            for (JsonNode child : node) {
                Integer found = findIntRecursive(child, field);
                if (found != null) {
                    return found;
                }
            }
        }
        return null;
    }

    private static String findTextRecursive(JsonNode node, String field) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (node.isObject() && node.has(field) && node.get(field).isValueNode()) {
            return node.get(field).asText();
        }
        if (node.isArray()) {
            for (JsonNode child : node) {
                String found = findTextRecursive(child, field);
                if (found != null) {
                    return found;
                }
            }
        } else if (node.isObject()) {
            for (JsonNode child : node) {
                String found = findTextRecursive(child, field);
                if (found != null) {
                    return found;
                }
            }
        }
        return null;
    }

    private static Long queryLong(Connection connection, String sql, int parameter) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, parameter);
            try (ResultSet rs = statement.executeQuery()) {
                return rs.next() ? rs.getLong(1) : 0L;
            }
        }
    }

    private static Integer getInt(ResultSet rs, String column) throws SQLException {
        int value = rs.getInt(column);
        return rs.wasNull() ? null : value;
    }

    private static Boolean getBoolean(ResultSet rs, String column) throws SQLException {
        boolean value = rs.getBoolean(column);
        return rs.wasNull() ? null : value;
    }

    private static Integer asInt(JsonNode node, String field) {
        JsonNode value = node.get(field);
        return value == null || value.isNull() || !value.canConvertToInt() ? null : value.asInt();
    }

    private static CheckResult checkEquals(String name, Object expected, Object actual, String details) {
        if (Objects.equals(expected, actual)) {
            return CheckResult.pass(name, expected, actual);
        }
        return CheckResult.fail(name, expected, actual, details);
    }

    private static String trimTrailingSlash(String value) {
        if (value == null || value.isBlank()) {
            return "http://localhost:8081";
        }
        return value.endsWith("/") ? value.substring(0, value.length() - 1) : value;
    }

    private static Integer parseInteger(String value) {
        try {
            return value == null ? null : Integer.parseInt(value);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /**
     * 실행 설정을 담는 클래스다.
     *
     * 값은 두 군데에서 올 수 있다.
     * - Gradle/명령행 인자: --clothes-id, --mode 등
     * - 환경변수: AUCTION_VERIFY_DB_URL, AUCTION_VERIFY_REDIS_HOST 등
     *
     * 비밀번호나 token은 코드에 직접 쓰지 않고 환경변수로 받는다.
     */
    static class Config {
        String mode;
        int clothesId;
        String dbUrl;
        String dbUsername;
        String dbPassword;
        String redisHost;
        int redisPort;
        String apiBaseUrl;
        String apiToken;
        String apiEmail;
        String apiPassword;
        Path reportPath;
        Path baselinePath;
        Path k6SummaryPath;
        int stableTimeoutMs;
        int stableSamples;
        int stableIntervalMs;
        boolean forceFail;

        static Config from(String[] args) {
            // 명령행 인자를 먼저 파싱한 뒤, 없는 값은 환경변수에서 가져온다.
            Map<String, String> options = parseArgs(args);
            Config config = new Config();
            config.mode = value(options, "mode", env("AUCTION_VERIFY_MODE", "verify"));
            config.clothesId = Integer.parseInt(required(options, "clothes-id", "AUCTION_VERIFY_CLOTHES_ID"));
            config.dbUrl = value(options, "db-url", env("AUCTION_VERIFY_DB_URL", env("DB_URL", null)));
            config.dbUsername = value(options, "db-username", env("AUCTION_VERIFY_DB_USERNAME", env("DB_USERNAME", null)));
            config.dbPassword = value(options, "db-password", env("AUCTION_VERIFY_DB_PASSWORD", env("DB_PASSWORD", "")));
            config.redisHost = value(options, "redis-host", env("AUCTION_VERIFY_REDIS_HOST", env("REDIS_HOST", "localhost")));
            config.redisPort = Integer.parseInt(value(options, "redis-port", env("AUCTION_VERIFY_REDIS_PORT", env("REDIS_PORT", "6379"))));
            config.apiBaseUrl = value(options, "api-base-url", env("AUCTION_VERIFY_API_BASE_URL", env("API_BASE_URL", "http://localhost:8081")));
            config.apiToken = value(options, "api-token", env("AUCTION_VERIFY_API_TOKEN", null));
            config.apiEmail = value(options, "api-email", env("AUCTION_VERIFY_API_EMAIL", env("API_EMAIL", null)));
            config.apiPassword = value(options, "api-password", env("AUCTION_VERIFY_API_PASSWORD", env("API_PASSWORD", null)));
            config.reportPath = path(value(options, "report", env("AUCTION_VERIFY_REPORT", null)));
            config.baselinePath = path(value(options, "baseline", env("AUCTION_VERIFY_BASELINE", null)));
            config.k6SummaryPath = path(value(options, "k6-summary", env("AUCTION_VERIFY_K6_SUMMARY", null)));
            config.stableTimeoutMs = Integer.parseInt(value(options, "stable-timeout-ms", env("AUCTION_VERIFY_STABLE_TIMEOUT_MS", "30000")));
            config.stableSamples = Integer.parseInt(value(options, "stable-samples", env("AUCTION_VERIFY_STABLE_SAMPLES", "3")));
            config.stableIntervalMs = Integer.parseInt(value(options, "stable-interval-ms", env("AUCTION_VERIFY_STABLE_INTERVAL_MS", "1000")));
            config.forceFail = options.containsKey("force-fail") || Boolean.parseBoolean(env("AUCTION_VERIFY_FORCE_FAIL", "false"));

            if (config.dbUrl == null || config.dbUrl.isBlank()) {
                throw new IllegalArgumentException("DB URL is required. Set DB_URL or AUCTION_VERIFY_DB_URL.");
            }
            if (config.dbUsername == null || config.dbUsername.isBlank()) {
                throw new IllegalArgumentException("DB username is required. Set DB_USERNAME or AUCTION_VERIFY_DB_USERNAME.");
            }
            if (config.reportPath == null) {
                config.reportPath = Path.of("auction_bidding_load_test", "reports",
                        "auction-consistency-" + config.mode + ".json");
            }
            return config;
        }

        Map<String, Object> safeEnvironment() {
            // 보고서에 환경 정보를 남기되, 비밀번호나 token 같은 비밀값은 절대 넣지 않는다.
            Map<String, Object> env = new LinkedHashMap<>();
            env.put("dbUrl", dbUrl);
            env.put("dbUsername", dbUsername);
            env.put("redisHost", redisHost);
            env.put("redisPort", redisPort);
            env.put("apiBaseUrl", apiBaseUrl);
            env.put("apiAuth", apiToken == null || apiToken.isBlank()
                    ? (apiEmail == null || apiEmail.isBlank() ? "none" : "login")
                    : "token");
            env.put("stableTimeoutMs", stableTimeoutMs);
            env.put("stableSamples", stableSamples);
            env.put("stableIntervalMs", stableIntervalMs);
            return env;
        }

        private static Map<String, String> parseArgs(String[] args) {
            // --key value 또는 --key=value 형태를 모두 지원한다.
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

        private static String required(Map<String, String> options, String key, String envName) {
            String value = value(options, key, env(envName, null));
            if (value == null || value.isBlank()) {
                throw new IllegalArgumentException("--" + key + " or " + envName + " is required.");
            }
            return value;
        }

        private static String value(Map<String, String> options, String key, String defaultValue) {
            return options.getOrDefault(key, defaultValue);
        }

        private static String env(String key, String defaultValue) {
            String value = System.getenv(key);
            return value == null || value.isBlank() ? defaultValue : value;
        }

        private static Path path(String value) {
            return value == null || value.isBlank() ? null : Path.of(value);
        }
    }

    /**
     * 최종 JSON 보고서의 최상위 구조다.
     *
     * snapshot 모드에서는 baseline 중심으로 채워지고,
     * verify 모드에서는 baseline, after, k6, checks가 함께 채워진다.
     */
    static class Report {
        public String mode;
        public String executedAt;
        public Map<String, Object> environment;
        public Target target;
        public State baseline;
        public State after;
        public StableResult stabilization;
        public K6Stats k6;
        public List<CheckResult> checks = new ArrayList<>();
        public String overallStatus;
        public String reportPath;

        public boolean hasFailure() {
            return checks.stream().anyMatch(c -> "FAIL".equals(c.status));
        }
    }

    // 검증 대상 경매를 식별하기 위한 요약 정보다.
    static class Target {
        public Integer clothesId;
        public Integer salesInfoId;
        public Boolean isBidding;
        public String auctionEndAt;
    }

    /**
     * 특정 시점에 읽은 전체 상태다.
     *
     * DB, Redis, API를 한 번에 샘플링해서 담는다.
     * 부하테스트 전 baseline도 State이고, 부하테스트 후 after도 State다.
     */
    static class State {
        public String readAt;
        public DbState db;
        public RedisState redis;
        public ApiState api;

        public String signature() {
            // 안정화 polling에서 사용하는 짧은 상태 요약 문자열이다.
            // 이 값이 여러 번 연속으로 같으면 "이제 상태가 더 이상 변하지 않는다"고 판단한다.
            return String.join("|",
                    String.valueOf(db == null ? null : db.currentBid),
                    String.valueOf(db == null ? null : db.bidCount),
                    String.valueOf(db == null ? null : db.bidRows),
                    String.valueOf(db == null ? null : db.maxBid),
                    String.valueOf(db == null ? null : db.maxBidId),
                    String.valueOf(redis == null ? null : redis.currentBid),
                    String.valueOf(redis == null ? null : redis.bidCount),
                    String.valueOf(redis == null ? null : redis.rankingSize),
                    String.valueOf(redis == null || redis.topRank == null ? null : redis.topRank.raw),
                    String.valueOf(api == null ? null : api.statusCode),
                    String.valueOf(api == null ? null : api.currentBid),
                    String.valueOf(api == null ? null : api.bidCount),
                    String.valueOf(api == null ? null : api.bidderCount));
        }
    }

    // MySQL에서 직접 읽고 계산한 경매 상태다.
    static class DbState {
        public boolean exists;
        public Integer salesInfoId;
        public Integer clothesId;
        public Integer ownerId;
        public Boolean isBidding;
        public Integer currentBid;
        public Integer minimumBid;
        public Integer bidCount;
        public String auctionEndAt;
        public List<BidRow> bids = new ArrayList<>();
        public int bidRows;
        public int distinctBidderCount;
        public Integer maxBid;
        public Long maxBidId;
        public Integer topBidderId;
        public Integer topBidPrice;
        public Long topBidId;
        public BidRow topBid;
        public BidRow firstBid;
        public Long orphanBidRows;
        public Long duplicateBidPriceGroups;
        public Long duplicateBidderPriceGroups;
        public SequenceAnalysis sequence;
        public List<TradeRow> tradeRows = new ArrayList<>();
    }

    // bids 테이블의 한 행을 보고서에 담기 위한 구조다.
    static class BidRow {
        public Long bidId;
        public Integer salesInfoId;
        public Integer bidderId;
        public Integer bidPrice;
        public String createdAt;
    }

    // trades 테이블의 한 행을 보고서에 담기 위한 구조다.
    static class TradeRow {
        public Long tradeId;
        public Integer sellerId;
        public Integer buyerId;
        public Integer price;
        public String status;
        public Integer clothesId;
        public String createdAt;
    }

    // bid_id 순서로 입찰 이력을 훑으며 규칙 위반 개수를 기록한 결과다.
    static class SequenceAnalysis {
        public int priceUnitViolations;
        public int minimumIncreaseViolations;
        public int consecutiveBidderViolations;
        public List<Long> priceUnitViolationBidIds = new ArrayList<>();
        public List<Long> minimumIncreaseViolationBidIds = new ArrayList<>();
        public List<Long> consecutiveBidderViolationBidIds = new ArrayList<>();
    }

    // Redis에서 직접 읽은 현재가 캐시와 랭킹 상태다.
    static class RedisState {
        public String currentKey;
        public String rankingKey;
        public boolean currentExists;
        public String currentRaw;
        public Long currentTtlSeconds;
        public Integer currentBid;
        public Integer bidCount;
        public String lastUpdatedAt;
        public String auctionEndAt;
        public boolean rankingExists;
        public Long rankingTtlSeconds;
        public int rankingSize;
        public RedisRankEntry topRank;
        public List<RedisRankEntry> ranking = new ArrayList<>();
    }

    // Redis sorted set ranking의 한 entry다.
    // raw는 Redis 원본 값이고, normalized는 serializer 흔적을 걷어낸 값이다.
    // score는 sorted set 점수이며, 경매 로직상 입찰가 의미다.
    static class RedisRankEntry {
        public String raw;
        public String normalized;
        public Double score;
        public Integer userId;
        public Integer bidPrice;
    }

    // 최종 조회 API(GET /api/clothes/{clothesId}) 응답에서 읽은 값이다.
    static class ApiState {
        public String url;
        public Integer statusCode;
        public Integer currentBid;
        public Integer minimumBid;
        public Integer bidCount;
        public Integer bidderCount;
        public Integer isBidding;
        public Integer ownerId;
        public String error;
        public String body;
    }

    // 부하테스트 종료 후 상태 안정화 polling 결과다.
    static class StableResult {
        public String startedAt;
        public String finishedAt;
        public boolean stable;
        public int samples;
        public int lastConsecutiveStableSamples;
        public String lastSignature;
        public State state;
    }

    // 검증 항목 하나의 결과다.
    // status는 PASS, FAIL, SKIP 중 하나다.
    static class CheckResult {
        public String name;
        public String status;
        public Object expected;
        public Object actual;
        public String details;

        static CheckResult pass(String name, Object expected, Object actual) {
            CheckResult result = new CheckResult();
            result.name = name;
            result.status = "PASS";
            result.expected = expected;
            result.actual = actual;
            return result;
        }

        static CheckResult fail(String name, Object expected, Object actual, String details) {
            CheckResult result = new CheckResult();
            result.name = name;
            result.status = "FAIL";
            result.expected = expected;
            result.actual = actual;
            result.details = details;
            return result;
        }

        static CheckResult skip(String name, Object expected, Object actual, String details) {
            CheckResult result = new CheckResult();
            result.name = name;
            result.status = "SKIP";
            result.expected = expected;
            result.actual = actual;
            result.details = details;
            return result;
        }
    }

    /**
     * k6 summary JSON에서 필요한 값만 뽑아 담는 클래스다.
     *
     * 주의:
     * checksPassed는 HTTP check 통과 횟수다.
     * 데이터 정합성 검증 통과 횟수가 아니다.
     */
    static class K6Stats {
        public boolean loaded;
        public String source;
        public Long httpReqs;
        public Long checksPassed;
        public Long checksFailed;
        public Double httpReqDurationP95Ms;
        public Long vusMax;
        public Long bidAttempts;
        public Long bidSuccess;
        public Long bidSuccessBeforeDeadline;
        public Long bidSuccessAfterDeadline;
        public Long winningBidderId;
        public Long winningBidPrice;
        public Long bidBusinessRejected;
        public Long bidServerErrors;
        public Long bidAuthErrors;
        public Long bidUnexpectedStatus;

        static K6Stats from(Path path) {
            // k6 summary 파일이 없으면 k6-vs-DB 검증은 SKIP된다.
            if (path == null || !Files.exists(path)) {
                return null;
            }
            K6Stats stats = new K6Stats();
            stats.loaded = true;
            stats.source = path.toString();
            try {
                JsonNode root = MAPPER.readTree(path.toFile());
                JsonNode metrics = root.path("metrics");
                stats.httpReqs = metricLong(metrics, "http_reqs", "count");
                stats.checksPassed = metricLong(metrics, "checks", "passes");
                stats.checksFailed = metricLong(metrics, "checks", "fails");
                stats.httpReqDurationP95Ms = metricDouble(metrics, "http_req_duration", "p(95)");
                stats.vusMax = metricLong(metrics, "vus_max", "max");
                stats.bidAttempts = firstNonNull(
                        metricLong(metrics, "bid_attempts", "count"),
                        metricLong(metrics, "close_race_bid_attempts", "count"));
                stats.bidSuccessBeforeDeadline = metricLong(metrics, "close_race_success_before_deadline", "count");
                stats.bidSuccessAfterDeadline = metricLong(metrics, "close_race_success_after_deadline", "count");
                Long successfulBidKey = metricLong(metrics, "close_race_successful_bid_key", "max");
                if (successfulBidKey != null) {
                    stats.winningBidderId = successfulBidKey % 1_000_000L;
                    stats.winningBidPrice = successfulBidKey / 1_000_000L;
                }
                stats.bidSuccess = firstNonNull(
                        metricLong(metrics, "bid_success", "count"),
                        sumIfPresent(stats.bidSuccessBeforeDeadline, stats.bidSuccessAfterDeadline));
                stats.bidBusinessRejected = firstNonNull(
                        metricLong(metrics, "bid_business_rejected", "count"),
                        metricLong(metrics, "close_race_business_rejected", "count"));
                stats.bidServerErrors = firstNonNull(
                        metricLong(metrics, "bid_server_errors", "count"),
                        metricLong(metrics, "close_race_server_errors", "count"));
                stats.bidAuthErrors = metricLong(metrics, "bid_auth_errors", "count");
                stats.bidUnexpectedStatus = firstNonNull(
                        metricLong(metrics, "bid_unexpected_status", "count"),
                        metricLong(metrics, "close_race_unexpected_status", "count"));
            } catch (Exception e) {
                stats.loaded = false;
                stats.source = path + " (" + e.getMessage() + ")";
            }
            return stats;
        }

        private static Long firstNonNull(Long primary, Long fallback) {
            return primary != null ? primary : fallback;
        }

        private static Long sumIfPresent(Long first, Long second) {
            if (first == null && second == null) {
                return null;
            }
            return (first == null ? 0L : first) + (second == null ? 0L : second);
        }
        private static Long metricLong(JsonNode metrics, String metric, String value) {
            JsonNode node = metrics.path(metric).path("values").path(value);
            return node.isNumber() ? node.asLong() : null;
        }

        private static Double metricDouble(JsonNode metrics, String metric, String value) {
            JsonNode node = metrics.path(metric).path("values").path(value);
            return node.isNumber() ? node.asDouble() : null;
        }
    }
}
