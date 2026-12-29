package com.contribflow.user;

import static org.assertj.core.api.Assertions.assertThat;

import com.contribflow.auth.entity.GithubCredential;
import com.contribflow.auth.repository.GithubCredentialRepository;
import com.contribflow.user.entity.User;
import com.contribflow.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class UserPersistenceTest {

    @Autowired
    private UserRepository users;

    @Autowired
    private GithubCredentialRepository credentials;

    @Test
    void savesUserAndCredential() {
        User user = users.saveAndFlush(new User(-1L, "test-user"));

        GithubCredential credential = new GithubCredential(user);
        credential.replaceTokens(new byte[] {1}, null, null, null, 1);
        credentials.saveAndFlush(credential);

        assertThat(users.findByGithubUserId(-1L)).isPresent();
        assertThat(credentials.findById(user.getId())).isPresent();
    }
}
