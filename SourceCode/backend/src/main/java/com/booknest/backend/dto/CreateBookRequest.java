
package com.booknest.backend.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record CreateBookRequest(

        @NotBlank @Size(max = 200) String title,

        @NotBlank @Size(max = 150) String author,

        @NotBlank @Size(max = 100) String category,

        String description,

        @NotNull @Positive @Digits(integer = 8, fraction = 2) BigDecimal price,

        @NotNull @PositiveOrZero Integer stockQuantity,

        String imageUrl) {
}
