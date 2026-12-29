package com.contribflow.sync.service;

import com.contribflow.github.client.GithubClient;
import com.contribflow.github.service.InstallationTokens;
import com.contribflow.issue.controller.IssueController;
import com.contribflow.pullrequest.controller.PullController;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.regex.Pattern;

@Service
@EnableScheduling
public class SyncService {
    public record Ref(long id) {}
    public record Num(int number) {}
    public record Event(String action, Ref repository, Num issue, Num pull_request, Ref comment) {}
    public record User(String login) {}
    public record GhComment(long id, User user, String body, String issue_url, String created_at) {}
    private static final Pattern NEXT = Pattern.compile("<(https://api\\.github\\.com/[^>]+)>;\\s*rel=\"next\"");

    private final JdbcClient db;
    private final GithubClient github;
    private final InstallationTokens installations;
    private final UserTokens users;
    private final IssueController issues;
    private final PullController pulls;

    public SyncService(JdbcClient db, GithubClient github, InstallationTokens installations,
                       UserTokens users, IssueController issues, PullController pulls) {
        this.db = db;
        this.github = github;
        this.installations = installations;
        this.users = users;
        this.issues = issues;
        this.pulls = pulls;
    }

    @Scheduled(fixedDelay = 60_000, initialDelay = 60_000)
    public void runDue() {
        var due = db.sql("""
                SELECT repository_id, job
                FROM (SELECT DISTINCT repository_id FROM tracked_repositories) t
                CROSS JOIN (VALUES ('ISSUES'), ('PULLS'), ('COMMENTS')) j(job)
                LEFT JOIN sync_state s USING (repository_id, job)
                WHERE COALESCE(s.next_run_at, now()) <= now()
                ORDER BY s.next_run_at NULLS FIRST LIMIT 6""").query().listOfRows();
        for (var row : due) {
            try {
                run(((Number) row.get("repository_id")).longValue(), (String) row.get("job"), null);
            } catch (ResponseStatusException e) {
                if (e.getStatusCode().value() == 429) return;
            } catch (RuntimeException ignored) {
                // run records the failure and retry time in sync_state.
            }
        }
    }

    /** A null token means this is a background run. */
    public void run(long repo, String job, String token) {
        if (!java.util.Set.of("ISSUES", "PULLS", "COMMENTS").contains(job))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown sync job");
        db.sql("INSERT INTO sync_state(repository_id, job) VALUES (?, ?) ON CONFLICT DO NOTHING")
                .params(repo, job).update();
        int claimed = db.sql("""
                UPDATE sync_state SET status = 'RUNNING', dirty = false,
                    locked_until = now() + interval '15 minutes'
                WHERE repository_id = ? AND job = ? AND (status <> 'RUNNING' OR locked_until < now())""")
                .params(repo, job).update();
        if (claimed == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "Sync already running");
        try {
            String name = db.sql("SELECT full_name FROM repositories WHERE id = ?")
                    .param(repo).query(String.class).single();
            String accessToken = token != null ? token : backgroundToken(repo);
            var info = github.get(accessToken, GithubClient.Repo.class, "/repos/" + name);
            if (info != null) db.sql("UPDATE repositories SET is_private = ? WHERE id = ?")
                    .params(info.isPrivate(), repo).update();
            switch (job) {
                case "ISSUES" -> issues.syncRepository(repo, name, accessToken);
                case "PULLS" -> pulls.syncRepository(repo, name, accessToken);
                case "COMMENTS" -> comments(repo, name, accessToken);
                default -> throw new IllegalStateException("Unknown sync job");
            }
            db.sql("""
                    UPDATE sync_state SET status = 'SUCCESS', attempts = 0, error = NULL, last_success_at = now(),
                        next_run_at = CASE WHEN dirty THEN now() ELSE now() + interval '10 minutes' END
                    WHERE repository_id = ? AND job = ?""").params(repo, job).update();
        } catch (RuntimeException e) {
            int code = e instanceof ResponseStatusException r ? r.getStatusCode().value() : 500;
            boolean inaccessible = code == 403 || code == 404;
            String message = e instanceof ResponseStatusException r ? r.getReason() : "Unexpected error";
            if (message == null || message.isBlank()) message = "Sync failed";
            if (message.length() > 300) message = message.substring(0, 300);
            Integer delay = inaccessible ? 1440 : code == 429 ? 60 : null;
            db.sql("""
                    UPDATE sync_state SET status = ?, attempts = attempts + 1, error = ?,
                        next_run_at = now() + make_interval(mins =>
                            COALESCE(?::int, LEAST(power(2, LEAST(attempts, 6))::int, 60)))
                    WHERE repository_id = ? AND job = ?""")
                    .params(inaccessible ? "INACCESSIBLE" : "FAILED", message, delay, repo, job).update();
            throw e;
        }
    }

    private String backgroundToken(long repo) {
        var installation = db.sql("""
                SELECT a.installation_id FROM user_authorized_repositories a
                JOIN github_installations i ON i.id = a.installation_id
                WHERE a.repository_id = ? AND NOT i.suspended LIMIT 1""")
                .param(repo).query(Long.class).optional();
        if (installation.isPresent()) return installations.get(installation.get());
        for (long user : db.sql("""
                SELECT t.user_id FROM tracked_repositories t JOIN repositories r ON r.id = t.repository_id
                WHERE r.id = ? AND NOT r.is_private""").param(repo).query(Long.class).list()) {
            try {
                return users.get(user);
            } catch (ResponseStatusException ignored) {
                // Try the next tracker in case this user's credential has expired.
            }
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No usable access to this repository");
    }

    private void comments(long repo, String name, String token) {
        var last = db.sql("SELECT extract(epoch FROM last_success_at)::bigint FROM sync_state "
                        + "WHERE repository_id = ? AND job = 'COMMENTS' AND last_success_at IS NOT NULL")
                .param(repo).query(Long.class).optional();
        Instant from = last.map(Instant::ofEpochSecond).orElseGet(() -> Instant.now().minus(30, ChronoUnit.DAYS));
        from = from.minusSeconds(60);
        String url = "https://api.github.com/repos/" + name
                + "/issues/comments?per_page=100&sort=updated&direction=asc&since=" + from;
        while (url != null) {
            var response = github.page(token, url, GhComment[].class);
            if (response.getBody() != null) {
                for (GhComment c : response.getBody()) {
                    if (c.issue_url() == null) continue;
                    String lastPart = c.issue_url().replaceAll(".*/", "");
                    db.sql("""
                            INSERT INTO issue_comments VALUES (?, ?, ?, ?, ?, CAST(? AS timestamptz))
                            ON CONFLICT (id) DO UPDATE SET body = EXCLUDED.body""")
                            .params(c.id(), repo, Integer.parseInt(lastPart),
                                    c.user() == null ? null : c.user().login(),
                                    c.body() == null ? "" : c.body(), c.created_at()).update();
                }
            }
            var next = NEXT.matcher(String.valueOf(response.getHeaders().getFirst("Link")));
            url = next.find() ? next.group(1) : null;
        }
    }

    public void onEvent(String event, Event payload) {
        if (payload == null || payload.repository() == null) return;
        long repo = payload.repository().id();
        if (payload.comment() != null && "deleted".equals(payload.action())) {
            if (event.equals("issue_comment"))
                db.sql("DELETE FROM issue_comments WHERE id = ?").param(payload.comment().id()).update();
            if (event.equals("pull_request_review_comment"))
                db.sql("DELETE FROM pr_feedback WHERE kind = 'COMMENT' AND id = ?")
                        .param(payload.comment().id()).update();
        }
        if (event.equals("issues") && ("deleted".equals(payload.action()) || "transferred".equals(payload.action()))
                && payload.issue() != null)
            db.sql("UPDATE issues SET state = 'deleted' WHERE repository_id = ? AND number = ?")
                    .params(repo, payload.issue().number()).update();
        if (payload.pull_request() != null)
            db.sql("UPDATE pull_requests SET ci_status = 'PENDING' WHERE repository_id = ? AND number = ?")
                    .params(repo, payload.pull_request().number()).update();
        else if (event.startsWith("check_") || event.equals("status"))
            db.sql("UPDATE pull_requests SET ci_status = 'PENDING' WHERE repository_id = ? AND state = 'OPEN'")
                    .param(repo).update();
        db.sql("UPDATE sync_state SET dirty = true, next_run_at = now() WHERE repository_id = ?")
                .param(repo).update();
    }
}
