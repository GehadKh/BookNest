
package com.booknest.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record CheckoutRequest(

        @NotEmpty(message = "Cart cannot be empty") List<@NotNull @Valid CheckoutItem> items

) {

    public record CheckoutItem(

            @NotNull(message = "Book ID is required") Long bookId,

            @NotNull(message = "Quantity is required") @Min(value = 1, message = "Quantity must be at least 1") Integer quantity

    ) {
    }
}
