package com.contribflow.dashboard;

import com.contribflow.auth.service.GithubAccountService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oauth2Login;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class DashboardTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcClient db;
    @Autowired GithubAccountService accounts;
    private static final long REPO = 900_000_003L;

    private long user(long githubId) {
        long id = accounts.saveLogin(Map.of("id", githubId, "login", "u" + githubId),
                new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER, "t",
                        Instant.now(), Instant.now().plusSeconds(3600)), null).getId();
        db.sql("INSERT INTO tracked_repositories(user_id, repository_id) VALUES (?, ?)")
                .params(id, REPO).update();
        return id;
    }

    private void contribution(long user, int number, String status) {
        db.sql("INSERT INTO contributions(user_id, repository_id, number, status) VALUES (?, ?, ?, ?)")
                .params(user, REPO, number, status).update();
    }

    private void pull(int number, long author, String state, int createdDaysAgo) {
        db.sql("""
                INSERT INTO pull_requests VALUES (?, ?, 't', '', 'u', ?, ?, false, 'b', 'x',
                    now() - make_interval(days => ?), now() - interval '1 day', 'NONE', 'NONE')""")
                .params(REPO, number, author, state, createdDaysAgo).update();
    }

    private ResultActions dashboard(long githubId) throws Exception {
        return mvc.perform(get("/api/dashboard")
                .with(oauth2Login().attributes(a -> a.put("id", githubId))));
    }

    @Test
    void countsOrdersAndIsolates() throws Exception {
        db.sql("INSERT INTO repositories(id, full_name, is_private, html_url) VALUES (?, 'o/d', false, 'x')")
                .param(REPO).update();
        long a = user(900_000_051L);
        long b = user(900_000_052L);
        for (int n = 1; n <= 2; n++)
            db.sql("INSERT INTO issues VALUES (?, ?, 't', '', 'open', 'u', '{}', '{}', 'x', now(), now())")
                    .params(REPO, n).update();
        contribution(a, 1, "IN_PROGRESS");
        contribution(a, 2, "COMPLETED");
        contribution(b, 1, "PLANNED");
        pull(10, 900_000_051L, "OPEN", 2);
        pull(11, 900_000_051L, "MERGED", 3);
        pull(12, 900_000_052L, "OPEN", 2);

        dashboard(900_000_051L)
                .andExpect(jsonPath("$.cards.repositories").value(1))
                .andExpect(jsonPath("$.cards.issues").value(2))
                .andExpect(jsonPath("$.cards.pulls").value(2))
                .andExpect(jsonPath("$.cards.open").value(1))
                .andExpect(jsonPath("$.cards.merged").value(1))
                .andExpect(jsonPath("$.cards.awaitingReview").value(1))
                .andExpect(jsonPath("$.statuses.IN_PROGRESS").value(1))
                .andExpect(jsonPath("$.statuses.COMPLETED").value(1))
                .andExpect(jsonPath("$.statuses.PLANNED").doesNotExist())
                .andExpect(jsonPath("$.monthly[11].tracked").value(2))
                .andExpect(jsonPath("$.monthly[11].completed").value(1))
                .andExpect(jsonPath("$.activity.length()").value(5))
                .andExpect(jsonPath("$.activity[0].kind").value("TRACKED"))
                .andExpect(jsonPath("$.activity[2].kind").value("PR_MERGED"))
                .andExpect(jsonPath("$.activity[4].number").value(11));
        dashboard(900_000_052L)
                .andExpect(jsonPath("$.cards.issues").value(1))
                .andExpect(jsonPath("$.cards.pulls").value(1))
                .andExpect(jsonPath("$.activity.length()").value(2));
    }
}
