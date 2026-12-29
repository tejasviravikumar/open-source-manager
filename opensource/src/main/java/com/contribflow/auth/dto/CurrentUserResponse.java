package com.contribflow.auth.dto;

import com.contribflow.user.entity.User;

public record CurrentUserResponse(Long id, Long githubUserId, String login, String name,
                                  String avatarUrl, String profileUrl, String email) {

    public static CurrentUserResponse from(User user) {
        return new CurrentUserResponse(user.getId(), user.getGithubUserId(), user.getLogin(),
                user.getName(), user.getAvatarUrl(), user.getProfileUrl(), user.getEmail());
    }
}
