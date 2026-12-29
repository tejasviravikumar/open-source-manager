package com.contribflow.issue;

import com.contribflow.auth.service.GithubAccountService;
import com.contribflow.github.client.GithubClient;
import com.contribflow.issue.controller.IssueController.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class IssueTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcClient db;
    @Autowired GithubAccountService accounts;
    @MockitoBean GithubClient github;
    private static final long REPO = 900_000_001L;

    private void user(long githubId) {
        long id = accounts.saveLogin(Map.of("id", githubId, "login", "u" + githubId),
                new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER, "t",
                        Instant.now(), Instant.now().plusSeconds(3600)), null).getId();
        db.sql("INSERT INTO tracked_repositories(user_id, repository_id) VALUES (?, ?)")
                .params(id, REPO).update();
    }

    private org.springframework.test.web.servlet.ResultActions as(long user, MockHttpServletRequestBuilder r)
            throws Exception {
        return mvc.perform(r.with(oauth2Login().attributes(a -> a.put("id", user))).with(csrf()));
    }

    private static GhIssue issue(int n) {
        return new GhIssue(n, "Bug " + n, null, "open", new GhUser("a"), List.of(), List.of(),
                "https://github.com/o/r/issues/" + n, "2026-01-01T00:00:00Z", "2026-01-02T00:00:00Z", null);
    }

    @Test
    void syncsSearchesAndTracks() throws Exception {
        db.sql("INSERT INTO repositories(id, full_name, is_private, html_url) VALUES (?, 'o/r', false, 'https://github.com/o/r')")
                .param(REPO).update();
        user(900_000_011L);
        user(900_000_012L);
        HttpHeaders link = new HttpHeaders();
        link.add("Link", "<https://api.github.com/next>; rel=\"next\"");
        when(github.page(any(), any(), eq(GhIssue[].class))).thenReturn(
                new ResponseEntity<>(new GhIssue[]{issue(1)}, link, HttpStatus.OK),
                new ResponseEntity<>(new GhIssue[]{issue(2)}, HttpStatus.OK),
                new ResponseEntity<>(new GhIssue[]{issue(1)}, HttpStatus.OK));

        for (int i = 0; i < 2; i++)
            as(900_000_011L, post("/api/issues/sync?repositoryId=" + REPO)).andExpect(status().isOk());
        as(900_000_011L, get("/api/issues?size=1&page=2"))
                .andExpect(jsonPath("$.total").value(2)).andExpect(jsonPath("$.items.length()").value(1));

        String path = "/api/contributions/" + REPO + "/1";
        for (long u : new long[]{900_000_011L, 900_000_012L})
            as(u, put(path).contentType("application/json").content("{\"status\":\"PLANNED\"}"))
                    .andExpect(status().isOk());
        as(900_000_011L, put(path).contentType("application/json").content("{\"status\":\"IN_PROGRESS\"}"));
        as(900_000_012L, get("/api/issues?mine=true"))
                .andExpect(jsonPath("$.items[0].status").value("PLANNED"));
        as(900_000_011L, delete(path));
        as(900_000_011L, get("/api/issues?mine=true")).andExpect(jsonPath("$.total").value(0));
        as(900_000_012L, get("/api/issues?mine=true")).andExpect(jsonPath("$.total").value(1));
    }
}
