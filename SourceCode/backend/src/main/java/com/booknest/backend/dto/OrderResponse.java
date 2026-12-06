package com.booknest.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(

        Long id,
        LocalDateTime orderDate,
        String status,
        BigDecimal total,
        List<OrderItemResponse> items

) {

    public record OrderItemResponse(

            Long bookId,
            String bookTitle,
            String bookAuthor,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal subtotal

    ) {
    }
}