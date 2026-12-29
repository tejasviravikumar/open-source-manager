package com.contribflow.github.client;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.spec.PKCS8EncodedKeySpec;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.function.Function;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

@Component
public class GithubClient {

    public record Account(long id, String login, String type) {
    }

    public record Installation(long id, Account account, String suspended_at) {
    }

    public record Installations(List<Installation> installations) {
    }

    public record Repo(long id, String full_name, String html_url,
                       @JsonProperty("private") boolean isPrivate, String description) {
    }

    public record Repos(List<Repo> repositories) {
    }

    public record Token(String token, String expires_at) {
    }

    private final RestClient http = RestClient.builder()
            .baseUrl("https://api.github.com")
            .defaultHeader("Accept", "application/vnd.github+json")
            .build();
    private final String appId;
    private final String keyPath;

    public GithubClient(@Value("${app.github.app-id}") String appId,
                        @Value("${app.github.private-key-path}") String keyPath) {
        this.appId = appId;
        this.keyPath = keyPath;
    }

    public <T> T get(String token, Class<T> type, String uri, Object... vars) {
        return call(() -> http.get().uri(uri, vars)
                .header("Authorization", "Bearer " + token).retrieve().body(type));
    }

    public <T> org.springframework.http.ResponseEntity<T> page(String token, String url, Class<T> type) {
        return call(() -> http.get().uri(java.net.URI.create(url))
                .header("Authorization", "Bearer " + token).retrieve().toEntity(type));
    }

    /** Reads every page of a wrapped list response. */
    public <W, T> List<T> all(String token, String path, Class<W> type, Function<W, List<T>> items) {
        List<T> result = new ArrayList<>();
        for (int page = 1; ; page++) {
            List<T> batch = items.apply(get(token, type, path + "?per_page=100&page=" + page));
            if (batch == null || batch.isEmpty()) {
                return result;
            }
            result.addAll(batch);
            if (batch.size() < 100) {
                return result;
            }
        }
    }

    public Token installationToken(long installationId) {
        String jwt = appJwt();
        return call(() -> http.post()
                .uri("/app/installations/{id}/access_tokens", installationId)
                .header("Authorization", "Bearer " + jwt).retrieve().body(Token.class));
    }

    private <T> T call(java.util.function.Supplier<T> request) {
        try {
            return request.get();
        } catch (RestClientResponseException e) {
            int code = e.getStatusCode().value();
            var headers = e.getResponseHeaders();
            boolean limited = code == 429 || (code == 403 && headers != null
                    && ("0".equals(headers.getFirst("x-ratelimit-remaining"))
                    || headers.getFirst("retry-after") != null));
            if (limited) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                        "GitHub rate limit reached");
            }
            if (code == 401) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Sign in with GitHub again");
            }
            if (code == 403 || code == 404) {
                throw new ResponseStatusException(HttpStatus.valueOf(code),
                        "GitHub resource not accessible");
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "GitHub request failed");
        } catch (ResourceAccessException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "GitHub unreachable");
        }
    }

    private String appJwt() {
        if (appId.isBlank() || keyPath.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "GitHub App not configured");
        }
        try {
            String pem = Files.readString(Path.of(keyPath))
                    .replaceAll("-----[^-]+-----|\\s", "");
            PrivateKey key = KeyFactory.getInstance("RSA")
                    .generatePrivate(new PKCS8EncodedKeySpec(Base64.getDecoder().decode(pem)));
            long now = Instant.now().getEpochSecond();
            String data = encode("{\"alg\":\"RS256\",\"typ\":\"JWT\"}") + "."
                    + encode("{\"iat\":" + (now - 60) + ",\"exp\":" + (now + 540)
                    + ",\"iss\":\"" + appId + "\"}");
            Signature signature = Signature.getInstance("SHA256withRSA");
            signature.initSign(key);
            signature.update(data.getBytes(StandardCharsets.UTF_8));
            return data + "." + Base64.getUrlEncoder().withoutPadding()
                    .encodeToString(signature.sign());
        } catch (Exception e) {
            throw new IllegalStateException("Could not sign GitHub App JWT");
        }
    }

    private static String encode(String json) {
        return Base64.getUrlEncoder().withoutPadding()
                .encodeToString(json.getBytes(StandardCharsets.UTF_8));
    }
}
