package com.contribflow.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.contribflow.auth.service.GithubAccountService;
import com.contribflow.security.GithubLoginSuccessHandler;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.security.oauth2.core.user.OAuth2User;

class GithubLoginSuccessHandlerTest {

    private final OAuth2AuthorizedClientService clients = mock(OAuth2AuthorizedClientService.class);
    private final GithubAccountService accounts = mock(GithubAccountService.class);
    private final GithubLoginSuccessHandler handler =
            new GithubLoginSuccessHandler(clients, accounts);

    private final MockHttpServletRequest request = new MockHttpServletRequest();
    private final MockHttpServletResponse response = new MockHttpServletResponse();

    @Test
    void savesLoginThenDiscardsPlaintextTokens() throws Exception {
        OAuth2AccessToken accessToken = stubClient();

        handler.onAuthenticationSuccess(request, response, authentication());

        verify(accounts).saveLogin(Map.of("id", 1), accessToken, null);
        verify(clients).removeAuthorizedClient("github", "1");
        assertThat(response.getRedirectedUrl()).isEqualTo("/api/auth/me");
    }

    @Test
    void endsSessionWhenSavingFails() throws Exception {
        stubClient();
        when(accounts.saveLogin(any(), any(), any())).thenThrow(new IllegalStateException());
        MockHttpSession session = new MockHttpSession();
        request.setSession(session);

        handler.onAuthenticationSuccess(request, response, authentication());

        assertThat(response.getStatus()).isEqualTo(500);
        assertThat(session.isInvalid()).isTrue();
        verify(clients).removeAuthorizedClient("github", "1");
    }

    private OAuth2AccessToken stubClient() {
        OAuth2AuthorizedClient client = mock(OAuth2AuthorizedClient.class);
        OAuth2AccessToken accessToken = mock(OAuth2AccessToken.class);
        when(client.getAccessToken()).thenReturn(accessToken);
        when(clients.loadAuthorizedClient("github", "1")).thenReturn(client);
        return accessToken;
    }

    private OAuth2AuthenticationToken authentication() {
        OAuth2User principal = mock(OAuth2User.class);
        when(principal.getName()).thenReturn("1");
        when(principal.getAttributes()).thenReturn(Map.of("id", 1));
        OAuth2AuthenticationToken token = mock(OAuth2AuthenticationToken.class);
        when(token.getAuthorizedClientRegistrationId()).thenReturn("github");
        when(token.getName()).thenReturn("1");
        when(token.getPrincipal()).thenReturn(principal);
        return token;
    }
}
