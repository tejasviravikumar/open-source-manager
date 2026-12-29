package com.contribflow.dashboard;

import com.contribflow.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class DashboardController {
    private static final String SQL = """
        WITH vis AS (SELECT r.* FROM repositories r WHERE NOT r.is_private OR EXISTS (
            SELECT 1 FROM user_authorized_repositories x WHERE x.user_id = :user AND x.repository_id = r.id)),
        tr AS (SELECT v.* FROM vis v JOIN tracked_repositories t ON t.repository_id = v.id AND t.user_id = :user),
        c AS (SELECT c.* FROM contributions c JOIN vis v ON v.id = c.repository_id WHERE c.user_id = :user),
        p AS (SELECT p.* FROM pull_requests p JOIN vis v ON v.id = p.repository_id
              JOIN users u ON u.github_user_id = p.author_id WHERE u.id = :user),
        a AS (
            SELECT at, kind, detail, repository_id, number FROM activity WHERE user_id = :user
            UNION ALL
            SELECT x.at, x.kind, x.detail, x.repository_id, x.number FROM activity x
              JOIN p ON p.repository_id = x.repository_id AND p.number = x.number WHERE x.user_id IS NULL
            UNION ALL
            SELECT f.submitted_at, CASE WHEN f.state = 'CHANGES_REQUESTED' THEN f.state ELSE 'REVIEW' END,
              f.state, f.repository_id, f.pr_number FROM pr_feedback f
              JOIN p ON p.repository_id = f.repository_id AND p.number = f.pr_number WHERE f.kind = 'REVIEW'),
        m AS (SELECT to_char(d, 'YYYY-MM') AS month FROM generate_series(
            date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') d)
        SELECT json_build_object(
          'cards', json_build_object(
            'repositories', (SELECT count(*) FROM tr),
            'issues', (SELECT count(*) FROM c),
            'pulls', (SELECT count(*) FROM p),
            'open', (SELECT count(*) FROM p WHERE state = 'OPEN'),
            'merged', (SELECT count(*) FROM p WHERE state = 'MERGED'),
            'awaitingReview', (SELECT count(*) FROM p WHERE state = 'OPEN' AND NOT draft
                AND review_status IN ('NONE', 'COMMENTED'))),
          'statuses', (SELECT COALESCE(json_object_agg(status, n), '{}') FROM
              (SELECT status, count(*) n FROM c GROUP BY status) s),
          'monthly', (SELECT json_agg(json_build_object('month', month,
              'tracked', (SELECT count(*) FROM a WHERE kind = 'TRACKED' AND to_char(at, 'YYYY-MM') = month),
              'completed', (SELECT count(DISTINCT (repository_id, number)) FROM a WHERE detail = 'COMPLETED'
                  AND kind IN ('TRACKED', 'STATUS') AND to_char(at, 'YYYY-MM') = month),
              'opened', (SELECT count(*) FROM p WHERE to_char(created_at, 'YYYY-MM') = month),
              'merged', (SELECT count(*) FROM a WHERE kind = 'PR_MERGED' AND to_char(at, 'YYYY-MM') = month)
              ) ORDER BY month) FROM m),
          'repositories', (SELECT COALESCE(json_agg(json_build_object('id', id, 'name', full_name,
              'owner', split_part(full_name, '/', 1), 'description', description,
              'issues', (SELECT count(*) FROM c WHERE c.repository_id = tr.id),
              'pulls', (SELECT count(*) FROM p WHERE p.repository_id = tr.id),
              'activity', (SELECT count(*) FROM a WHERE a.repository_id = tr.id),
              'lastSync', (SELECT max(last_success_at) FROM sync_state s WHERE s.repository_id = tr.id)
              ) ORDER BY full_name), '[]') FROM tr),
          'activity', (SELECT COALESCE(json_agg(z ORDER BY z.at DESC), '[]') FROM
              (SELECT a.at, a.kind, a.detail, a.number, v.full_name AS repository,
                 'https://github.com/' || v.full_name || '/issues/' || a.number AS url
               FROM a JOIN vis v ON v.id = a.repository_id ORDER BY a.at DESC LIMIT 30) z)
        )::text""";

    private final JdbcClient db;
    private final UserRepository users;

    public DashboardController(JdbcClient db, UserRepository users) {
        this.db = db;
        this.users = users;
    }

    @GetMapping(value = "/api/dashboard", produces = "application/json")
    public String dashboard(@AuthenticationPrincipal OAuth2User principal) {
        Number id = principal.getAttribute("id");
        long user = users.findByGithubUserId(id.longValue())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)).getId();
        return db.sql(SQL).param("user", user).query(String.class).single();
    }
}
