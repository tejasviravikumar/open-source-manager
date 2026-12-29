package com.contribflow.security;

import com.contribflow.auth.service.GithubAccountService;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.stereotype.Component;

@Component
public class GithubLoginSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private static final Logger log = LoggerFactory.getLogger(GithubLoginSuccessHandler.class);

    private final OAuth2AuthorizedClientService authorizedClients;
    private final GithubAccountService accounts;

    public GithubLoginSuccessHandler(OAuth2AuthorizedClientService authorizedClients,
                                     GithubAccountService accounts) {
        super("/api/auth/me");
        this.authorizedClients = authorizedClients;
        this.accounts = accounts;
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication)
            throws IOException, ServletException {
        OAuth2AuthenticationToken token = (OAuth2AuthenticationToken) authentication;
        String registrationId = token.getAuthorizedClientRegistrationId();
        try {
            OAuth2AuthorizedClient client = authorizedClients.loadAuthorizedClient(
                    registrationId, token.getName());
            accounts.saveLogin(token.getPrincipal().getAttributes(),
                    client.getAccessToken(), client.getRefreshToken());
        } catch (RuntimeException e) {
            // Only the type is logged: messages could contain sensitive values.
            log.error("Could not save GitHub login: {}", e.getClass().getSimpleName());
            new SecurityContextLogoutHandler().logout(request, response, authentication);
            response.sendError(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            return;
        } finally {
            // Do not keep the plaintext tokens in server memory.
            authorizedClients.removeAuthorizedClient(registrationId, token.getName());
        }
        super.onAuthenticationSuccess(request, response, authentication);
    }
}
