package com.contribflow.common.response;

import java.time.Instant;

public record ApiResponse<T>(boolean success, T data, Instant timestamp) {

    public static <T> ApiResponse<T> of(boolean success, T data) {
        return new ApiResponse<>(success, data, Instant.now());
    }
}
