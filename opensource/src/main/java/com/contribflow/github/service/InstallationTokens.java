package com.contribflow.github.service;

import com.contribflow.github.client.GithubClient;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

@Service
public class InstallationTokens {

    private final GithubClient github;
    private final Map<Long, GithubClient.Token> cache = new ConcurrentHashMap<>();

    public InstallationTokens(GithubClient github) {
        this.github = github;
    }

    /** Reuses a token until five minutes before it expires. */
    public String get(long installationId) {
        return cache.compute(installationId, (id, old) ->
                old != null && Instant.parse(old.expires_at()).isAfter(Instant.now().plusSeconds(300))
                        ? old : github.installationToken(id)).token();
    }

    public void evict(long installationId) {
        cache.remove(installationId);
    }
}
