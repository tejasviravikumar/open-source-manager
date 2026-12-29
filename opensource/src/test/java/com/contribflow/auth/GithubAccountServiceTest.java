package com.contribflow.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.contribflow.auth.entity.GithubCredential;
import com.contribflow.auth.repository.GithubCredentialRepository;
import com.contribflow.auth.service.GithubAccountService;
import com.contribflow.security.TokenEncryptor;
import com.contribflow.user.entity.User;
import jakarta.persistence.EntityManager;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.security.oauth2.core.OAuth2RefreshToken;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class GithubAccountServiceTest {

    @Autowired
    private GithubAccountService accounts;

    @Autowired
    private GithubCredentialRepository credentials;

    @Autowired
    private TokenEncryptor encryptor;

    @Autowired
    private EntityManager entityManager;

    @Test
    void storesTokensEncrypted() {
        User user = save("first-login", "access-one", "refresh-one");

        GithubCredential stored = reload(user);

        assertThat(new String(stored.getAccessTokenEnc(), StandardCharsets.ISO_8859_1))
                .doesNotContain("access-one");
        assertThat(new String(stored.getRefreshTokenEnc(), StandardCharsets.ISO_8859_1))
                .doesNotContain("refresh-one");
        assertThat(encryptor.decrypt(stored.getAccessTokenEnc(), user.getId() + ":access"))
                .isEqualTo("access-one");
        assertThat(encryptor.decrypt(stored.getRefreshTokenEnc(), user.getId() + ":refresh"))
                .isEqualTo("refresh-one");
    }

    @Test
    void updatesReturningUserWithoutDuplicates() {
        User first = save("old-login", "access-one", "refresh-one");
        reload(first);
        long credentialCount = credentials.count();

        User second = save("new-login", "access-two", null);
        GithubCredential stored = reload(second);

        assertThat(second.getId()).isEqualTo(first.getId());
        assertThat(accounts.findByGithubUserId(-100L).orElseThrow().getLogin())
                .isEqualTo("new-login");
        assertThat(credentials.count()).isEqualTo(credentialCount);
        assertThat(encryptor.decrypt(stored.getAccessTokenEnc(), second.getId() + ":access"))
                .isEqualTo("access-two");
        assertThat(stored.getRefreshTokenEnc()).isNull();
    }

    private User save(String login, String access, String refresh) {
        Instant now = Instant.now();
        return accounts.saveLogin(
                Map.of("id", -100, "login", login),
                new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER, access,
                        now, now.plusSeconds(3600)),
                refresh == null ? null : new OAuth2RefreshToken(refresh, now));
    }

    private GithubCredential reload(User user) {
        entityManager.flush();
        entityManager.clear();
        return credentials.findById(user.getId()).orElseThrow();
    }
}
