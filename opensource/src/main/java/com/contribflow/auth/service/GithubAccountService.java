package com.contribflow.auth.service;

import com.contribflow.auth.entity.GithubCredential;
import com.contribflow.auth.repository.GithubCredentialRepository;
import com.contribflow.security.TokenEncryptor;
import com.contribflow.user.entity.User;
import com.contribflow.user.repository.UserRepository;
import java.util.Map;
import java.util.Optional;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.security.oauth2.core.OAuth2RefreshToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GithubAccountService {

    private static final int KEY_VERSION = 1;

    private final UserRepository users;
    private final GithubCredentialRepository credentials;
    private final TokenEncryptor encryptor;

    public GithubAccountService(UserRepository users, GithubCredentialRepository credentials,
                                TokenEncryptor encryptor) {
        this.users = users;
        this.credentials = credentials;
        this.encryptor = encryptor;
    }

    /** Creates or updates the user and their single credential in one transaction. */
    @Transactional
    public User saveLogin(Map<String, Object> profile, OAuth2AccessToken accessToken,
                          OAuth2RefreshToken refreshToken) {
        Long githubUserId = ((Number) profile.get("id")).longValue();
        String login = (String) profile.get("login");

        User user = users.findByGithubUserId(githubUserId)
                .orElseGet(() -> new User(githubUserId, login));
        user.updateProfile(login,
                (String) profile.get("name"),
                (String) profile.get("avatar_url"),
                (String) profile.get("html_url"),
                (String) profile.get("email"));
        User savedUser = users.save(user);

        GithubCredential credential = credentials.findById(savedUser.getId())
                .orElseGet(() -> new GithubCredential(savedUser));
        credential.replaceTokens(
                encryptor.encrypt(accessToken.getTokenValue(), savedUser.getId() + ":access"),
                refreshToken == null ? null
                        : encryptor.encrypt(refreshToken.getTokenValue(), savedUser.getId() + ":refresh"),
                accessToken.getExpiresAt(),
                refreshToken == null ? null : refreshToken.getExpiresAt(),
                KEY_VERSION);
        credentials.save(credential);
        return savedUser;
    }

    @Transactional(readOnly = true)
    public Optional<User> findByGithubUserId(Long githubUserId) {
        return users.findByGithubUserId(githubUserId);
    }
}
