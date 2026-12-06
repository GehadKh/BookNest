package com.booknest.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record QuestionRequest(

        @NotBlank(message = "Question is required") @Size(max = 1000, message = "Question must not exceed 1000 characters") String question

) {
}