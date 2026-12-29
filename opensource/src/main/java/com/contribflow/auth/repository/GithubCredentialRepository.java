package com.contribflow.auth.repository;

import com.contribflow.auth.entity.GithubCredential;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GithubCredentialRepository extends JpaRepository<GithubCredential, Long> {
}
