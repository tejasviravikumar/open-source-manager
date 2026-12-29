package com.contribflow.github;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "app.github.webhook-secret=test-secret")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class WebhookTest {

    private static final long INSTALLATION_ID = 999_000_001L;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcClient db;

    private void send(String action, String delivery, String secret, int expected) throws Exception {
        String body = """
                {"action":"%s","installation":{"id":%d,"account":{"id":1,"login":"t","type":"User"}}}"""
                .formatted(action, INSTALLATION_ID);
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        mvc.perform(post("/api/github/webhook").contentType("application/json").content(body)
                        .header("X-GitHub-Event", "installation")
                        .header("X-GitHub-Delivery", delivery)
                        .header("X-Hub-Signature-256", "sha256=" + HexFormat.of()
                                .formatHex(mac.doFinal(body.getBytes(StandardCharsets.UTF_8)))))
                .andExpect(status().is(expected));
    }

    private long count(String condition) {
        return db.sql("SELECT count(*) FROM github_installations WHERE id = "
                        + INSTALLATION_ID + condition)
                .query(Long.class).single();
    }

    private static String id() {
        return UUID.randomUUID().toString();
    }

    @Test
    void rejectsBadSignature() throws Exception {
        send("created", id(), "wrong", 401);
        assertEquals(0, count(""));
    }

    @Test
    void updatesStatusAndIgnoresDuplicates() throws Exception {
        String first = id();
        send("created", first, "test-secret", 200);
        send("suspend", id(), "test-secret", 200);
        assertEquals(1, count(" AND suspended"));
        send("unsuspend", id(), "test-secret", 200);
        assertEquals(1, count(" AND NOT suspended"));
        send("deleted", id(), "test-secret", 200);
        send("created", first, "test-secret", 200);
        assertEquals(0, count(""));
    }
}
