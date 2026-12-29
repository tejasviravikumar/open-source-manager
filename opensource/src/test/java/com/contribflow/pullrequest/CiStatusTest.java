package com.contribflow.pullrequest;

import com.contribflow.pullrequest.controller.PullController;
import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.assertEquals;

class CiStatusTest {
    @Test
    void summarizesResults() {
        assertEquals("NONE", PullController.summarize(List.of(), false));
        assertEquals("SUCCESS", PullController.summarize(List.of("success", "skipped"), false));
        assertEquals("PENDING", PullController.summarize(List.of("success", "pending"), false));
        assertEquals("CANCELLED", PullController.summarize(List.of("cancelled"), false));
        assertEquals("FAILURE", PullController.summarize(List.of("pending", "timed_out"), false));
        assertEquals("UNAVAILABLE", PullController.summarize(List.of("success"), true));
    }
}
