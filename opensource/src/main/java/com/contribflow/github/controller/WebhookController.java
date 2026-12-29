package com.contribflow.github.controller;

import com.contribflow.github.client.GithubClient.Installation;
import com.contribflow.github.service.InstallationTokens;
import com.contribflow.sync.service.SyncService;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

@RestController
public class WebhookController {

    public record Ref(long id) {
    }

    public record Payload(String action, Installation installation, List<Ref> repositories_removed) {
    }

    private final JdbcClient db;
    private final ObjectMapper json;
    private final InstallationTokens tokens;
    private final SyncService sync;
    private final String secret;

    public WebhookController(JdbcClient db, ObjectMapper json, InstallationTokens tokens, SyncService sync,
                             @Value("${app.github.webhook-secret:}") String secret) {
        this.db = db;
        this.json = json;
        this.tokens = tokens;
        this.sync = sync;
        this.secret = secret;
    }

    @PostMapping("/api/github/webhook")
    @Transactional
    public void receive(@RequestBody byte[] body,
                        @RequestHeader(value = "X-Hub-Signature-256", required = false) String signature,
                        @RequestHeader("X-GitHub-Delivery") String delivery,
                        @RequestHeader("X-GitHub-Event") String event) throws GeneralSecurityException {
        if (secret.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        }
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String expected = "sha256=" + HexFormat.of().formatHex(mac.doFinal(body));
        if (signature == null || !MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.US_ASCII), signature.getBytes(StandardCharsets.US_ASCII))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }

        // A rollback also removes this row, so a failed delivery can be redelivered.
        if (db.sql("INSERT INTO webhook_deliveries(delivery_id) VALUES (?) ON CONFLICT DO NOTHING")
                .param(delivery).update() == 0) {
            return;
        }
        if (!event.equals("installation") && !event.equals("installation_repositories")) {
            sync.onEvent(event, json.readValue(body, SyncService.Event.class));
            return;
        }

        Payload payload = json.readValue(body, Payload.class);
        Installation installation = payload.installation();
        if (event.equals("installation_repositories")) {
            // Added repositories appear at the user's next sync, after an access check.
            if (payload.repositories_removed() != null) {
                for (Ref repository : payload.repositories_removed()) {
                    db.sql("DELETE FROM user_authorized_repositories "
                                    + "WHERE installation_id = ? AND repository_id = ?")
                            .params(installation.id(), repository.id()).update();
                }
            }
            return;
        }

        switch (payload.action()) {
            case "deleted" -> db.sql("DELETE FROM github_installations WHERE id = ?")
                    .param(installation.id()).update();
            case "created", "suspend", "unsuspend" -> {
                boolean suspended = payload.action().equals("suspend");
                db.sql("""
                        INSERT INTO github_installations(id, account_id, account_login, account_type, suspended)
                        VALUES (?, ?, ?, ?, ?)
                        ON CONFLICT (id) DO UPDATE SET account_id = EXCLUDED.account_id,
                            account_login = EXCLUDED.account_login, account_type = EXCLUDED.account_type,
                            suspended = EXCLUDED.suspended, updated_at = now()""")
                        .params(installation.id(), installation.account().id(),
                                installation.account().login(), installation.account().type(), suspended)
                        .update();
                if (suspended) {
                    db.sql("DELETE FROM user_authorized_repositories WHERE installation_id = ?")
                            .param(installation.id()).update();
                }
            }
            default -> {
            }
        }
        tokens.evict(installation.id());
    }
}
