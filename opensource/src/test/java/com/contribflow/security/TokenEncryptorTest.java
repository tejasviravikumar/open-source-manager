package com.contribflow.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Base64;
import org.junit.jupiter.api.Test;

class TokenEncryptorTest {

    private final TokenEncryptor encryptor =
            new TokenEncryptor(Base64.getEncoder().encodeToString(new byte[32]));

    @Test
    void decryptsWhatItEncrypted() {
        byte[] encrypted = encryptor.encrypt("sample-token", "1:access");

        assertThat(encryptor.decrypt(encrypted, "1:access")).isEqualTo("sample-token");
    }

    @Test
    void usesANewIvEveryTime() {
        assertThat(encryptor.encrypt("sample-token", "1:access"))
                .isNotEqualTo(encryptor.encrypt("sample-token", "1:access"));
    }

    @Test
    void rejectsChangedData() {
        byte[] encrypted = encryptor.encrypt("sample-token", "1:access");
        encrypted[encrypted.length - 1] ^= 1;

        assertThatThrownBy(() -> encryptor.decrypt(encrypted, "1:access"))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void rejectsWrongContext() {
        byte[] encrypted = encryptor.encrypt("sample-token", "1:access");

        assertThatThrownBy(() -> encryptor.decrypt(encrypted, "2:access"))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void rejectsShortKey() {
        String shortKey = Base64.getEncoder().encodeToString(new byte[16]);

        assertThatThrownBy(() -> new TokenEncryptor(shortKey))
                .isInstanceOf(IllegalStateException.class);
    }
}
