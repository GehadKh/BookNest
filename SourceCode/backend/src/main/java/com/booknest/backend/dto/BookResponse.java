package com.booknest.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.booknest.backend.entity.Book;

public record BookResponse(
        Long id,
        String title,
        String author,
        String category,
        String description,
        BigDecimal price,
        Integer stockQuantity,
        String imageUrl,
        LocalDateTime createdAt) {

    public static BookResponse from(Book book) {
        return new BookResponse(book.getId(), book.getTitle(), book.getAuthor(), book.getCategory(),
                book.getDescription(), book.getPrice(), book.getStockQuantity(), book.getImageUrl(), book.getCreatedAt());
    }
}
