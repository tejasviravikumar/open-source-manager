package com.contribflow.github.controller;

import com.contribflow.github.client.GithubClient;
import com.contribflow.github.client.GithubClient.Installation;
import com.contribflow.github.client.GithubClient.Installations;
import com.contribflow.github.client.GithubClient.Repo;
import com.contribflow.github.client.GithubClient.Repos;
import com.contribflow.sync.service.UserTokens;
import com.contribflow.user.repository.UserRepository;
import jakarta.servlet.http.HttpSession;
import java.net.URI;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class GithubController {

    private final GithubClient github;
    private final UserRepository users;
    private final UserTokens userTokens;
    private final JdbcClient db;
    private final TransactionTemplate tx;
    private final String slug;

    public GithubController(GithubClient github, UserRepository users, UserTokens userTokens,
                            JdbcClient db, TransactionTemplate tx,
                            @Value("${app.github.slug}") String slug) {
        this.github = github;
        this.users = users;
        this.userTokens = userTokens;
        this.db = db;
        this.tx = tx;
        this.slug = slug;
    }

    @GetMapping("/github/install")
    public ResponseEntity<Void> install(HttpSession session) {
        if (slug.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        }
        String state = UUID.randomUUID().toString();
        session.setAttribute("installState", state);
        return redirect("https://github.com/apps/" + slug + "/installations/new?state=" + state);
    }

    @GetMapping("/github/setup")
    public ResponseEntity<Void> setup(@AuthenticationPrincipal OAuth2User principal, HttpSession session,
                                      @RequestParam(name = "installation_id", required = false) Long id,
                                      @RequestParam(name = "setup_action", required = false) String action,
                                      @RequestParam(required = false) String state) {
        Object expected = session.getAttribute("installState");
        session.removeAttribute("installState");
        // GitHub's installation setup redirect includes installation_id, but may
        // omit the state supplied to /installations/new. If GitHub did return a
        // state, still require an exact match. When it is absent, the installation
        // is authenticated below by checking it against this user's installations.
        boolean validState = expected != null && expected.equals(state);
        boolean missingStateWithInstallation = state == null && id != null;
        if (!"update".equals(action) && !validState && !missingStateWithInstallation) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid state");
        }
        // The URL's ID is untrusted: GitHub must list it for this user.
        Set<Long> verified = sync(userId(principal));
        if (id != null && !verified.contains(id)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Installation not verified");
        }
        return redirect("/");
    }

    /** Also removes uninstalled installations and records suspension. */
    @PostMapping("/github/sync")
    public void refresh(@AuthenticationPrincipal OAuth2User principal) {
        sync(userId(principal));
    }

    @GetMapping("/github/installations")
    public List<Map<String, Object>> installations(@AuthenticationPrincipal OAuth2User principal) {
        return db.sql("""
                SELECT i.id, i.account_login, i.account_type, i.suspended
                FROM github_installations i JOIN user_installations u ON u.installation_id = i.id
                WHERE u.user_id = ? ORDER BY i.account_login""")
                .param(userId(principal)).query().listOfRows();
    }

    @GetMapping("/repositories/authorized")
    public List<Map<String, Object>> authorized(@AuthenticationPrincipal OAuth2User principal) {
        return db.sql("""
                SELECT r.*, a.installation_id FROM repositories r
                JOIN user_authorized_repositories a ON a.repository_id = r.id
                WHERE a.user_id = ? ORDER BY r.full_name""")
                .param(userId(principal)).query().listOfRows();
    }

    @GetMapping("/repositories/tracked")
    public List<Map<String, Object>> tracked(@AuthenticationPrincipal OAuth2User principal) {
        return db.sql("""
                SELECT r.* FROM repositories r JOIN tracked_repositories t ON t.repository_id = r.id
                WHERE t.user_id = ? AND (NOT r.is_private OR EXISTS (
                    SELECT 1 FROM user_authorized_repositories a
                    WHERE a.user_id = t.user_id AND a.repository_id = r.id))
                ORDER BY r.full_name""")
                .param(userId(principal)).query().listOfRows();
    }

    public record TrackRequest(String fullName) {
    }

    /** Works for any public repository, or a private one the user is authorized for. */
    @PostMapping("/repositories/tracked")
    public void track(@AuthenticationPrincipal OAuth2User principal, @RequestBody TrackRequest body) {
        String name = body.fullName();
        if (name == null || !name.matches("[A-Za-z0-9-]+/(?!\\.{1,2}$)[A-Za-z0-9._-]+")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use owner/repository");
        }
        long userId = userId(principal);
        String[] parts = name.split("/");
        Repo repo = github.get(userToken(userId), Repo.class,
                "/repos/{owner}/{repo}", parts[0], parts[1]);
        tx.executeWithoutResult(status -> {
            save(repo);
            boolean allowed = !repo.isPrivate() || db.sql("""
                    SELECT count(*) FROM user_authorized_repositories
                    WHERE user_id = ? AND repository_id = ?""")
                    .params(userId, repo.id()).query(Long.class).single() > 0;
            if (!allowed) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN);
            }
            db.sql("INSERT INTO tracked_repositories(user_id, repository_id) VALUES (?, ?) "
                            + "ON CONFLICT DO NOTHING")
                    .params(userId, repo.id()).update();
        });
    }

    @DeleteMapping("/repositories/tracked/{id}")
    public void untrack(@AuthenticationPrincipal OAuth2User principal, @PathVariable long id) {
        db.sql("DELETE FROM tracked_repositories WHERE user_id = ? AND repository_id = ?")
                .params(userId(principal), id).update();
    }

    private Set<Long> sync(long userId) {
        String token = userToken(userId);
        List<Installation> found = github.all(token, "/user/installations",
                Installations.class, Installations::installations);
        Map<Long, List<Repo>> repos = new HashMap<>();
        for (Installation installation : found) {
            repos.put(installation.id(), installation.suspended_at() != null ? List.of()
                    : github.all(token, "/user/installations/" + installation.id() + "/repositories",
                    Repos.class, Repos::repositories));
        }
        tx.executeWithoutResult(status -> {
            // Cascades remove stale per-user repository authorizations before rebuilding them.
            db.sql("DELETE FROM user_installations WHERE user_id = ?").param(userId).update();
            for (Installation installation : found) {
                db.sql("""
                        INSERT INTO github_installations(id, account_id, account_login, account_type, suspended)
                        VALUES (?, ?, ?, ?, ?)
                        ON CONFLICT (id) DO UPDATE SET account_id = EXCLUDED.account_id,
                            account_login = EXCLUDED.account_login, account_type = EXCLUDED.account_type,
                            suspended = EXCLUDED.suspended, updated_at = now()""")
                        .params(installation.id(), installation.account().id(),
                                installation.account().login(), installation.account().type(),
                                installation.suspended_at() != null).update();
                db.sql("INSERT INTO user_installations VALUES (?, ?)")
                        .params(userId, installation.id()).update();
                for (Repo repo : repos.get(installation.id())) {
                    save(repo);
                    db.sql("INSERT INTO user_authorized_repositories VALUES (?, ?, ?) "
                                    + "ON CONFLICT DO NOTHING")
                            .params(userId, installation.id(), repo.id()).update();
                }
            }
        });
        return repos.keySet();
    }

    private void save(Repo repo) {
        db.sql("""
                INSERT INTO repositories(id, full_name, is_private, html_url) VALUES (?, ?, ?, ?)
                ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name,
                    is_private = EXCLUDED.is_private, html_url = EXCLUDED.html_url""")
                .params(repo.id(), repo.full_name(), repo.isPrivate(), repo.html_url()).update();
        db.sql("UPDATE repositories SET description = ? WHERE id = ?")
                .params(repo.description(), repo.id()).update();
    }

    private long userId(OAuth2User principal) {
        Number githubId = principal.getAttribute("id");
        return users.findByGithubUserId(githubId.longValue())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)).getId();
    }

    private String userToken(long userId) {
        return userTokens.get(userId);
    }

    private static ResponseEntity<Void> redirect(String url) {
        return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(url)).build();
    }
}
