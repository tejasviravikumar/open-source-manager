package com.contribflow.pullrequest.controller;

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

import java.util.*;
import java.util.function.Supplier;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/pulls")
public class PullController {
    public record GhUser(long id, String login) {}
    public record Head(String ref, String sha) {}
    public record GhPull(int number, String title, String body, GhUser user, String state, boolean draft,
                         Head head, String html_url, String created_at, String updated_at, String merged_at) {}
    public record GhReview(long id, GhUser user, String state, String body, String submitted_at) {}
    public record GhComment(long id, GhUser user, String body, String created_at) {}
    public record Check(String status, String conclusion) {}
    public record Checks(List<Check> check_runs) {}
    public record Commit(String state) {}
    public record Combined(List<Commit> statuses) {}
    record Fetched(GhPull pr, List<GhReview> reviews, List<GhComment> comments, String ci) {}

    private static final Pattern CLOSES =
            Pattern.compile("(?i)\\b(?:close[sd]?|fix(?:es|ed)?|resolve[sd]?):?\\s+#(\\d{1,9})\\b");
    private static final String VISIBLE = """
            (NOT r.is_private OR EXISTS (SELECT 1 FROM user_authorized_repositories a
             WHERE a.user_id = :user AND a.repository_id = r.id))""";

    private final GithubClient github;
    private final JdbcClient db;
    private final TransactionTemplate tx;
    private final UserRepository users;
    private final GithubCredentialRepository credentials;
    private final TokenEncryptor encryptor;

    public PullController(GithubClient github, JdbcClient db, TransactionTemplate tx, UserRepository users,
                          GithubCredentialRepository credentials, TokenEncryptor encryptor) {
        this.github = github;
        this.db = db;
        this.tx = tx;
        this.users = users;
        this.credentials = credentials;
        this.encryptor = encryptor;
    }

    @PostMapping("/sync")
    public Map<String, Integer> sync(@AuthenticationPrincipal OAuth2User principal,
                                     @RequestParam long repositoryId) {
        long user = userId(principal);
        String repo = db.sql("SELECT r.full_name FROM repositories r JOIN tracked_repositories t "
                        + "ON t.repository_id = r.id WHERE t.user_id = :user AND r.id = :id AND " + VISIBLE)
                .param("user", user).param("id", repositoryId).query(String.class).optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        String token = encryptor.decrypt(credentials.findById(user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED))
                .getAccessTokenEnc(), user + ":access");
        String base = "/repos/" + repo;

        List<GhPull> pulls = new ArrayList<>(Arrays.asList(github.get(token, GhPull[].class,
                base + "/pulls?state=all&sort=updated&direction=desc&per_page=30")));
        Set<Integer> seen = new HashSet<>();
        pulls.forEach(p -> seen.add(p.number()));
        for (int n : db.sql("SELECT number FROM pull_requests WHERE repository_id = ? AND state = 'OPEN'")
                .param(repositoryId).query(Integer.class).list())
            if (!seen.contains(n)) pulls.add(github.get(token, GhPull.class, base + "/pulls/" + n));

        List<Fetched> found = new ArrayList<>();
        for (GhPull p : pulls) {
            found.add(new Fetched(p,
                    github.all(token, base + "/pulls/" + p.number() + "/reviews",
                            GhReview[].class, Arrays::asList),
                    github.all(token, base + "/pulls/" + p.number() + "/comments",
                            GhComment[].class, Arrays::asList),
                    ciStatus(token, base + "/commits/" + p.head().sha())));
        }
        tx.executeWithoutResult(s -> {
            found.forEach(f -> save(repositoryId, f));
            updateContributions(repositoryId);
        });
        return Map.of("synced", found.size());
    }

    private String ciStatus(String token, String commit) {
        List<String> results = new ArrayList<>();
        boolean denied = false;
        var checks = allowed(() -> github.all(token, commit + "/check-runs", Checks.class, Checks::check_runs));
        if (checks.isEmpty()) denied = true;
        else for (Check c : checks.get())
            results.add(!"completed".equals(c.status()) ? "pending" : c.conclusion());
        var combined = allowed(() -> github.get(token, Combined.class, commit + "/status?per_page=100"));
        if (combined.isEmpty()) denied = true;
        else combined.get().statuses().forEach(c -> results.add(c.state()));
        return summarize(results, denied);
    }

    public static String summarize(List<String> results, boolean denied) {
        if (results.stream().anyMatch(r -> !List.of("success", "neutral", "skipped", "pending", "cancelled")
                .contains(r))) return "FAILURE";
        if (denied) return "UNAVAILABLE";
        if (results.contains("pending")) return "PENDING";
        if (results.contains("cancelled")) return "CANCELLED";
        return results.isEmpty() ? "NONE" : "SUCCESS";
    }

    private <T> Optional<T> allowed(Supplier<T> request) {
        try {
            return Optional.of(request.get());
        } catch (ResponseStatusException e) {
            int code = e.getStatusCode().value();
            if (code == 403 || code == 404) return Optional.empty();
            throw e;
        }
    }

    private void save(long repo, Fetched f) {
        GhPull p = f.pr();
        Map<String, String> verdicts = new HashMap<>();
        for (GhReview r : f.reviews())
            if (r.user() != null && !List.of("COMMENTED", "PENDING").contains(r.state()))
                verdicts.put(r.user().login(), r.state());
        String review = verdicts.containsValue("CHANGES_REQUESTED") ? "CHANGES_REQUESTED"
                : verdicts.containsValue("APPROVED") ? "APPROVED"
                : f.reviews().isEmpty() ? "NONE" : "COMMENTED";
        String state = p.merged_at() != null ? "MERGED" : p.state().toUpperCase(Locale.ROOT);
        String body = Objects.toString(p.body(), "");

        db.sql("""
                INSERT INTO pull_requests VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
                    CAST(? AS timestamptz), CAST(? AS timestamptz), ?, ?)
                ON CONFLICT (repository_id, number) DO UPDATE SET title = EXCLUDED.title, body = EXCLUDED.body,
                    state = EXCLUDED.state, draft = EXCLUDED.draft, branch = EXCLUDED.branch,
                    updated_at = EXCLUDED.updated_at, review_status = EXCLUDED.review_status,
                    ci_status = EXCLUDED.ci_status""")
                .params(repo, p.number(), p.title(), body, p.user() == null ? null : p.user().login(),
                        p.user() == null ? null : p.user().id(), state, p.draft(), p.head().ref(),
                        p.html_url(), p.created_at(), p.updated_at(), review, f.ci())
                .update();
        for (GhReview r : f.reviews())
            if (r.submitted_at() != null)
                feedback("REVIEW", r.id(), repo, p.number(), r.user(), r.state(), r.body(), r.submitted_at());
        for (GhComment c : f.comments())
            feedback("COMMENT", c.id(), repo, p.number(), c.user(), null, c.body(), c.created_at());

        db.sql("DELETE FROM pr_issues WHERE repository_id = ? AND pr_number = ?")
                .params(repo, p.number()).update();
        var m = CLOSES.matcher(body);
        while (m.find())
            db.sql("INSERT INTO pr_issues VALUES (?, ?, ?) ON CONFLICT DO NOTHING")
                    .params(repo, p.number(), Integer.parseInt(m.group(1))).update();
    }

    private void feedback(String kind, long id, long repo, int pr, GhUser author,
                          String state, String body, String at) {
        db.sql("""
                INSERT INTO pr_feedback VALUES (?, ?, ?, ?, ?, ?, ?, CAST(? AS timestamptz))
                ON CONFLICT (kind, id) DO UPDATE SET state = EXCLUDED.state, body = EXCLUDED.body""")
                .params(kind, id, repo, pr, author == null ? null : author.login(), state,
                        Objects.toString(body, ""), at)
                .update();
    }

    private void updateContributions(long repo) {
        db.sql("""
                UPDATE contributions c SET status = s.next, updated_at = now()
                FROM (SELECT u.id AS user_id, l.issue_number AS number,
                        CASE WHEN bool_or(p.state = 'MERGED') THEN 'COMPLETED'
                             WHEN bool_or(p.state = 'OPEN') THEN 'PR_OPEN' ELSE 'IN_PROGRESS' END AS next
                      FROM pr_issues l
                      JOIN pull_requests p ON p.repository_id = l.repository_id AND p.number = l.pr_number
                      JOIN users u ON u.github_user_id = p.author_id
                      WHERE l.repository_id = :repo GROUP BY u.id, l.issue_number) s
                WHERE c.repository_id = :repo AND c.user_id = s.user_id AND c.number = s.number
                  AND ((s.next = 'COMPLETED' AND c.status <> 'ABANDONED')
                    OR (s.next = 'PR_OPEN' AND c.status IN ('PLANNED', 'IN_PROGRESS'))
                    OR (s.next = 'IN_PROGRESS' AND c.status = 'PR_OPEN'))""")
                .param("repo", repo).update();
    }

    @GetMapping(produces = "application/json")
    public String list(@AuthenticationPrincipal OAuth2User principal,
                       @RequestParam(defaultValue = "1") int page) {
        if (page < 1) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return db.sql("""
                WITH m AS (SELECT p.*, r.full_name AS repository FROM pull_requests p
                    JOIN repositories r ON r.id = p.repository_id
                    JOIN tracked_repositories t ON t.repository_id = r.id AND t.user_id = :user
                    WHERE %s)
                SELECT json_build_object('total', (SELECT count(*) FROM m), 'items', COALESCE(json_agg(x), '[]'))::text
                FROM (SELECT m.*,
                    (SELECT json_agg(f ORDER BY f.submitted_at) FROM pr_feedback f
                      WHERE f.repository_id = m.repository_id AND f.pr_number = m.number) AS feedback,
                    (SELECT json_agg(json_build_object('number', l.issue_number, 'status', c.status))
                      FROM pr_issues l LEFT JOIN contributions c ON c.user_id = :user
                        AND c.repository_id = l.repository_id AND c.number = l.issue_number
                      WHERE l.repository_id = m.repository_id AND l.pr_number = m.number) AS issues
                    FROM m ORDER BY updated_at DESC, repository_id, number LIMIT 20 OFFSET :offset) x"""
                .formatted(VISIBLE))
                .param("user", userId(principal)).param("offset", (page - 1L) * 20)
                .query(String.class).single();
    }

    private long userId(OAuth2User principal) {
        Number id = principal.getAttribute("id");
        return users.findByGithubUserId(id.longValue())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)).getId();
    }
}
