package com.booknest.backend.dto;

import java.time.LocalDateTime;

public record QuestionResponse(

        Long id,
        Long bookId,
        String bookTitle,
        String username,
        String question,
        String answer,
        LocalDateTime createdAt,
        LocalDateTime answeredAt

) {
}