package com.contribflow.issue.controller;

import com.contribflow.auth.repository.GithubCredentialRepository;
import com.contribflow.github.client.GithubClient;
import com.contribflow.security.TokenEncryptor;
import com.contribflow.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api")
public class IssueController {
    public record GhUser(String login) {}
    public record Label(String name) {}
    public record GhIssue(int number, String title, String body, String state, GhUser user,
                          List<Label> labels, List<GhUser> assignees, String html_url,
                          String created_at, String updated_at, Object pull_request) {}
    public enum Status { PLANNED, IN_PROGRESS, PR_OPEN, COMPLETED, ABANDONED }
    public record StatusRequest(Status status) {}

    private static final Pattern NEXT = Pattern.compile("<(https://api\\.github\\.com/[^>]+)>;\\s*rel=\"next\"");
    private static final String VISIBLE = """
            (NOT r.is_private OR EXISTS (SELECT 1 FROM user_authorized_repositories a
             WHERE a.user_id = :user AND a.repository_id = r.id))""";

    private final GithubClient github;
    private final JdbcClient db;
    private final TransactionTemplate tx;
    private final UserRepository users;
    private final GithubCredentialRepository credentials;
    private final TokenEncryptor encryptor;

    public IssueController(GithubClient github, JdbcClient db, TransactionTemplate tx, UserRepository users,
                           GithubCredentialRepository credentials, TokenEncryptor encryptor) {
        this.github = github;
        this.db = db;
        this.tx = tx;
        this.users = users;
        this.credentials = credentials;
        this.encryptor = encryptor;
    }

    @PostMapping("/issues/sync")
    public Map<String, Object> sync(@AuthenticationPrincipal OAuth2User principal,
                                    @RequestParam long repositoryId) {
        long user = userId(principal);
        String repo = db.sql("SELECT r.full_name FROM repositories r JOIN tracked_repositories t "
                        + "ON t.repository_id = r.id WHERE t.user_id = :user AND r.id = :id AND " + VISIBLE)
                .param("user", user).param("id", repositoryId).query(String.class).optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var credential = credentials.findById(user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        String token = encryptor.decrypt(credential.getAccessTokenEnc(), user + ":access");

        Instant started = Instant.now();
        var since = db.sql("SELECT synced_until::text FROM issue_sync WHERE repository_id = ?")
                .param(repositoryId).query(String.class).optional();
        String url = "https://api.github.com/repos/" + repo + "/issues?per_page=100&sort=updated&"
                + since.map(s -> "state=all&direction=asc&since=" + s.replace(" ", "T").replace("+", "%2B"))
                .orElse("state=open&direction=desc");
        List<GhIssue> found = new ArrayList<>();
        for (int pages = 0; url != null && pages < 10; pages++) {
            var response = github.page(token, url, GhIssue[].class);
            if (response.getBody() != null) found.addAll(Arrays.asList(response.getBody()));
            var next = NEXT.matcher(String.valueOf(response.getHeaders().getFirst("Link")));
            url = next.find() ? next.group(1) : null;
        }
        String until = url != null && since.isPresent() && !found.isEmpty()
                ? found.getLast().updated_at() : started.toString();
        tx.executeWithoutResult(s -> {
            for (GhIssue i : found) {
                if (i.pull_request() != null) continue;
                db.sql("""
                        INSERT INTO issues VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?,
                            CAST(? AS timestamptz), CAST(? AS timestamptz))
                        ON CONFLICT (repository_id, number) DO UPDATE SET title = EXCLUDED.title,
                            body = EXCLUDED.body, state = EXCLUDED.state, labels = EXCLUDED.labels,
                            assignees = EXCLUDED.assignees, updated_at = EXCLUDED.updated_at""")
                        .params(repositoryId, i.number(), i.title(), Objects.toString(i.body(), ""), i.state(),
                                i.user() == null ? null : i.user().login(),
                                i.labels().stream().map(Label::name).toArray(String[]::new),
                                i.assignees().stream().map(GhUser::login).toArray(String[]::new),
                                i.html_url(), i.created_at(), i.updated_at())
                        .update();
            }
            db.sql("""
                    INSERT INTO issue_sync VALUES (?, CAST(? AS timestamptz))
                    ON CONFLICT (repository_id) DO UPDATE SET synced_until = EXCLUDED.synced_until""")
                    .params(repositoryId, until).update();
        });
        return Map.of("fetched", found.stream().filter(i -> i.pull_request() == null).count(), "more", url != null);
    }

    @GetMapping(value = "/issues", produces = "application/json")
    public String search(@AuthenticationPrincipal OAuth2User principal,
                         @RequestParam(defaultValue = "0") long repositoryId,
                         @RequestParam(defaultValue = "0") int number,
                         @RequestParam(defaultValue = "") String q,
                         @RequestParam(defaultValue = "") String label,
                         @RequestParam(defaultValue = "") String assignee,
                         @RequestParam(defaultValue = "open") String state,
                         @RequestParam(defaultValue = "false") boolean mine,
                         @RequestParam(defaultValue = "1") int page,
                         @RequestParam(defaultValue = "20") int size) {
        if (page < 1 || size < 1 || size > 100) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return db.sql("""
                WITH m AS (
                    SELECT i.*, r.full_name AS repository, c.status FROM issues i
                    JOIN repositories r ON r.id = i.repository_id
                    LEFT JOIN contributions c ON c.user_id = :user
                        AND c.repository_id = i.repository_id AND c.number = i.number
                    WHERE %s
                      AND ((:mine AND c.user_id IS NOT NULL) OR (NOT :mine AND EXISTS (
                          SELECT 1 FROM tracked_repositories t
                          WHERE t.user_id = :user AND t.repository_id = r.id)))
                      AND (:repo = 0 OR i.repository_id = :repo)
                      AND (:number = 0 OR i.number = :number)
                      AND (:state = 'all' OR i.state = :state)
                      AND (:label = '' OR :label = ANY(i.labels))
                      AND (:assignee = '' OR :assignee = ANY(i.assignees))
                      AND (:q = '' OR strpos(lower(i.title || ' ' || i.body), lower(:q)) > 0))
                SELECT json_build_object('total', (SELECT count(*) FROM m), 'items', COALESCE(
                    (SELECT json_agg(p) FROM (SELECT * FROM m ORDER BY updated_at DESC, repository_id, number
                     LIMIT :size OFFSET :offset) p), '[]'::json))::text""".formatted(VISIBLE))
                .param("user", userId(principal)).param("mine", mine).param("repo", repositoryId)
                .param("number", number).param("state", state).param("label", label)
                .param("assignee", assignee).param("q", q).param("size", size)
                .param("offset", (page - 1L) * size).query(String.class).single();
    }

    @PutMapping("/contributions/{repositoryId}/{number}")
    public void save(@AuthenticationPrincipal OAuth2User principal, @PathVariable long repositoryId,
                     @PathVariable int number, @RequestBody StatusRequest body) {
        if (body.status() == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        int rows = db.sql("""
                INSERT INTO contributions(user_id, repository_id, number, status)
                SELECT :user, i.repository_id, i.number, :status FROM issues i
                JOIN repositories r ON r.id = i.repository_id
                WHERE i.repository_id = :repo AND i.number = :number AND %s
                ON CONFLICT (user_id, repository_id, number)
                DO UPDATE SET status = EXCLUDED.status, updated_at = now()""".formatted(VISIBLE))
                .param("user", userId(principal)).param("status", body.status().name())
                .param("repo", repositoryId).param("number", number).update();
        if (rows == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    @DeleteMapping("/contributions/{repositoryId}/{number}")
    public void remove(@AuthenticationPrincipal OAuth2User principal, @PathVariable long repositoryId,
                       @PathVariable int number) {
        db.sql("DELETE FROM contributions WHERE user_id = ? AND repository_id = ? AND number = ?")
                .params(userId(principal), repositoryId, number).update();
    }

    private long userId(OAuth2User principal) {
        Number id = principal.getAttribute("id");
        return users.findByGithubUserId(id.longValue())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)).getId();
    }
}
