package com.contribflow.auth.entity;

import com.contribflow.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "github_credentials")
public class GithubCredential {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "access_token_enc", nullable = false)
    private byte[] accessTokenEnc;

    @Column(name = "refresh_token_enc")
    private byte[] refreshTokenEnc;

    @Column(name = "access_expires_at")
    private Instant accessExpiresAt;

    @Column(name = "refresh_expires_at")
    private Instant refreshExpiresAt;

    @Column(name = "key_version", nullable = false)
    private int keyVersion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private CredentialStatus status;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected GithubCredential() {
    }

    public GithubCredential(User user) {
        this.user = user;
        this.status = CredentialStatus.ACTIVE;
    }

    public void replaceTokens(byte[] accessTokenEnc, byte[] refreshTokenEnc,
                              Instant accessExpiresAt, Instant refreshExpiresAt,
                              int keyVersion) {
        this.accessTokenEnc = accessTokenEnc;
        this.refreshTokenEnc = refreshTokenEnc;
        this.accessExpiresAt = accessExpiresAt;
        this.refreshExpiresAt = refreshExpiresAt;
        this.keyVersion = keyVersion;
        this.status = CredentialStatus.ACTIVE;
    }

    public void requireReauthentication() {
        this.status = CredentialStatus.REAUTH_REQUIRED;
    }

    @PrePersist
    @PreUpdate
    void touch() {
        updatedAt = Instant.now();
    }

    public Long getUserId() {
        return userId;
    }

    public CredentialStatus getStatus() {
        return status;
    }

    public byte[] getAccessTokenEnc() {
        return accessTokenEnc;
    }

    public byte[] getRefreshTokenEnc() {
        return refreshTokenEnc;
    }

    public Instant getAccessExpiresAt() {
        return accessExpiresAt;
    }
}
