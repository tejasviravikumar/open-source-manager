package com.contribflow.pullrequest;

import com.contribflow.auth.service.GithubAccountService;
import com.contribflow.github.client.GithubClient;
import com.contribflow.pullrequest.controller.PullController.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.doReturn;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class PullSyncTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcClient db;
    @Autowired GithubAccountService accounts;
    @MockitoBean GithubClient github;
    private static final long REPO = 900_000_002L;
    private static final long GITHUB_USER = 900_000_021L;
    private static final String AT = "2026-01-01T00:00:00Z";

    private void sync(String state, String mergedAt) throws Exception {
        GhPull pr = new GhPull(3, "Fix", "Fixes #1", new GhUser(GITHUB_USER, "u"), state, false,
                new Head("b", "sha"), "https://github.com/o/p/pull/3", AT, AT, mergedAt);
        doReturn(new GhPull[]{pr}).when(github).get(any(), eq(GhPull[].class), anyString());
        mvc.perform(post("/api/pulls/sync?repositoryId=" + REPO)
                        .with(oauth2Login().attributes(a -> a.put("id", GITHUB_USER))).with(csrf()))
                .andExpect(status().isOk());
    }

    private String text(String sql) {
        return db.sql(sql).param(REPO).query(String.class).single();
    }

    @Test
    void updatesContributionWithoutDuplicates() throws Exception {
        long user = accounts.saveLogin(Map.of("id", GITHUB_USER, "login", "u"),
                new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER, "t",
                        Instant.now(), Instant.now().plusSeconds(3600)), null).getId();
        db.sql("INSERT INTO repositories(id, full_name, is_private, html_url) VALUES (?, 'o/p', false, 'https://github.com/o/p')")
                .param(REPO).update();
        db.sql("INSERT INTO tracked_repositories(user_id, repository_id) VALUES (?, ?)")
                .params(user, REPO).update();
        db.sql("INSERT INTO issues VALUES (?, 1, 't', '', 'open', 'u', '{}', '{}', 'x', now(), now())")
                .param(REPO).update();
        db.sql("INSERT INTO contributions(user_id, repository_id, number, status) VALUES (?, ?, 1, 'IN_PROGRESS')")
                .params(user, REPO).update();

        doReturn(List.of(new GhReview(900_000_031L, new GhUser(1, "r"), "APPROVED", "", AT)))
                .when(github).all(any(), endsWith("/reviews"), eq(GhReview[].class), any());
        doReturn(List.of(new GhComment(900_000_041L, new GhUser(1, "r"), "ok", AT)))
                .when(github).all(any(), endsWith("/comments"), eq(GhComment[].class), any());
        doReturn(List.of(new Check("completed", "success")))
                .when(github).all(any(), endsWith("/check-runs"), eq(Checks.class), any());
        doReturn(new Combined(List.of())).when(github).get(any(), eq(Combined.class), anyString());

        sync("open", null);
        assertEquals("PR_OPEN", text("SELECT status FROM contributions WHERE repository_id = ?"));

        sync("closed", AT);
        assertEquals("COMPLETED", text("SELECT status FROM contributions WHERE repository_id = ?"));
        assertEquals("1", text("SELECT count(*) FROM pull_requests WHERE repository_id = ?"));
        assertEquals("2", text("SELECT count(*) FROM pr_feedback WHERE repository_id = ?"));
    }
}
