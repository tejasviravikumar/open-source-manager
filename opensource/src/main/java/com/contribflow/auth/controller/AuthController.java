package com.contribflow.auth.controller;

import com.contribflow.auth.dto.CurrentUserResponse;
import com.contribflow.auth.service.GithubAccountService;
import com.contribflow.common.response.ApiResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final GithubAccountService accounts;

    public AuthController(GithubAccountService accounts) {
        this.accounts = accounts;
    }

    @GetMapping("/me")
    public ApiResponse<CurrentUserResponse> me(@AuthenticationPrincipal OAuth2User principal) {
        Number githubUserId = principal.getAttribute("id");
        return accounts.findByGithubUserId(githubUserId.longValue())
                .map(user -> ApiResponse.of(true, CurrentUserResponse.from(user)))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    /** The token a browser client must send with POST requests such as logout. */
    @GetMapping("/csrf")
    public CsrfToken csrf(CsrfToken token) {
        token.getToken();
        return token;
    }
}
