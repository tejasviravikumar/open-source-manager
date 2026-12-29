package com.contribflow.github;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.contribflow.github.client.GithubClient;
import com.contribflow.github.service.InstallationTokens;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class InstallationTokensTest {

    @Test
    void cachesAndRegenerates() {
        GithubClient github = mock(GithubClient.class);
        when(github.installationToken(1)).thenReturn(
                new GithubClient.Token("old", Instant.now().plusSeconds(60).toString()),
                new GithubClient.Token("new", Instant.now().plusSeconds(3600).toString()));
        InstallationTokens tokens = new InstallationTokens(github);

        assertEquals("old", tokens.get(1));
        assertEquals("new", tokens.get(1));
        assertEquals("new", tokens.get(1));
        verify(github, times(2)).installationToken(1);
    }
}
