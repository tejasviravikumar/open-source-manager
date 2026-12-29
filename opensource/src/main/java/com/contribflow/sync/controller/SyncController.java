package com.contribflow.sync.controller;

import com.contribflow.sync.service.SyncService;
import com.contribflow.sync.service.UserTokens;
import com.contribflow.user.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class SyncController {
    private static final String MINE = """
            FROM repositories r JOIN tracked_repositories t ON t.repository_id = r.id AND t.user_id = :user
            WHERE (NOT r.is_private OR EXISTS (SELECT 1 FROM user_authorized_repositories a
                WHERE a.user_id = :user AND a.repository_id = r.id))""";
    private final SyncService sync;
    private final UserTokens tokens;
    private final UserRepository users;
    private final JdbcClient db;

    public SyncController(SyncService sync, UserTokens tokens, UserRepository users, JdbcClient db) {
        this.sync = sync;
        this.tokens = tokens;
        this.users = users;
        this.db = db;
    }

    @PostMapping({"/sync", "/issues/sync", "/pulls/sync"})
    public void run(@AuthenticationPrincipal OAuth2User principal, @RequestParam long repositoryId,
                    HttpServletRequest request) {
        long user = userId(principal);
        check(user, repositoryId);
        String token = tokens.get(user);
        String path = request.getRequestURI();
        List<String> jobs = path.endsWith("/issues/sync") ? List.of("ISSUES")
                : path.endsWith("/pulls/sync") ? List.of("PULLS") : List.of("ISSUES", "PULLS", "COMMENTS");
        for (String job : jobs) sync.run(repositoryId, job, token);
    }

    @GetMapping("/sync")
    public List<Map<String, Object>> status(@AuthenticationPrincipal OAuth2User principal) {
        return db.sql("SELECT r.id, r.full_name, s.job, s.status, s.last_success_at, s.error "
                        + "FROM (SELECT r.id, r.full_name " + MINE + ") r "
                        + "LEFT JOIN sync_state s ON s.repository_id = r.id ORDER BY r.full_name, s.job")
                .param("user", userId(principal)).query().listOfRows();
    }

    @GetMapping("/comments/{repositoryId}/{number}")
    public List<Map<String, Object>> comments(@AuthenticationPrincipal OAuth2User principal,
                                              @PathVariable long repositoryId, @PathVariable int number) {
        check(userId(principal), repositoryId);
        return db.sql("SELECT id, author, body, created_at FROM issue_comments "
                        + "WHERE repository_id = ? AND number = ? ORDER BY created_at")
                .params(repositoryId, number).query().listOfRows();
    }

    private void check(long user, long repositoryId) {
        long count = db.sql("SELECT count(*) " + MINE + " AND r.id = :id")
                .param("user", user).param("id", repositoryId).query(Long.class).single();
        if (count == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    private long userId(OAuth2User principal) {
        Number id = principal.getAttribute("id");
        return users.findByGithubUserId(id.longValue())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)).getId();
    }
}
