package com.contribflow.sync.service;

import com.contribflow.auth.repository.GithubCredentialRepository;
import com.contribflow.security.TokenEncryptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Map;

@Service
public class UserTokens {
    private final GithubCredentialRepository credentials;
    private final TokenEncryptor encryptor;
    private final TransactionTemplate tx;
    @Value("${spring.security.oauth2.client.registration.github.client-id}") String clientId;
    @Value("${spring.security.oauth2.client.registration.github.client-secret}") String clientSecret;

    public UserTokens(GithubCredentialRepository credentials, TokenEncryptor encryptor, TransactionTemplate tx) {
        this.credentials = credentials;
        this.encryptor = encryptor;
        this.tx = tx;
    }

    /** Refreshes an expiring token. Refresh tokens are single-use, so calls are serialized. */
    public synchronized String get(long userId) {
        return tx.execute(s -> {
            var credential = credentials.findById(userId).orElseThrow(UserTokens::signIn);
            var expires = credential.getAccessExpiresAt();
            if (expires == null || expires.isAfter(Instant.now().plusSeconds(300)))
                return encryptor.decrypt(credential.getAccessTokenEnc(), userId + ":access");
            if (credential.getRefreshTokenEnc() == null) throw signIn();

            var form = new LinkedMultiValueMap<String, String>();
            form.add("client_id", clientId);
            form.add("client_secret", clientSecret);
            form.add("grant_type", "refresh_token");
            form.add("refresh_token", encryptor.decrypt(credential.getRefreshTokenEnc(), userId + ":refresh"));
            Map<?, ?> response = RestClient.create().post()
                    .uri("https://github.com/login/oauth/access_token")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(form).retrieve().body(Map.class);
            if (response == null || !(response.get("access_token") instanceof String access)
                    || !(response.get("refresh_token") instanceof String refresh)
                    || !(response.get("expires_in") instanceof Number accessSeconds)
                    || !(response.get("refresh_token_expires_in") instanceof Number refreshSeconds))
                throw signIn();

            credential.replaceTokens(encryptor.encrypt(access, userId + ":access"),
                    encryptor.encrypt(refresh, userId + ":refresh"),
                    Instant.now().plusSeconds(accessSeconds.longValue()),
                    Instant.now().plusSeconds(refreshSeconds.longValue()), 1);
            credentials.save(credential);
            return access;
        });
    }

    private static ResponseStatusException signIn() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in with GitHub again");
    }
}
