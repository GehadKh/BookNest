
package com.booknest.backend.service;

import java.util.List;
import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.booknest.backend.dto.BookResponse;
import com.booknest.backend.dto.CreateBookRequest;
import com.booknest.backend.entity.Book;
import com.booknest.backend.repository.BookRepository;

@Service
public class BookService {

    private final BookRepository books;

    public BookService(BookRepository books) {
        this.books = books;
    }

    // Display, search and filter books
    public List<BookResponse> findBooks(
            String search, String category) {

        return books.findAll().stream()
                .filter(book -> !StringUtils.hasText(search)
                        || contains(book.getTitle(), search)
                        || contains(book.getAuthor(), search))
                .filter(book -> !StringUtils.hasText(category)
                        || contains(book.getCategory(), category))
                .map(BookResponse::from)
                .toList();
    }

    // Add a new book
    @Transactional
    public BookResponse addBook(CreateBookRequest request) {

        Book book = new Book();

        book.setTitle(request.title().trim());
        book.setAuthor(request.author().trim());
        book.setCategory(request.category().trim());
        book.setDescription(request.description());
        book.setPrice(request.price());
        book.setStockQuantity(request.stockQuantity());
        book.setImageUrl(request.imageUrl());
        book.setCreatedAt(LocalDateTime.now());

        Book savedBook = books.save(book);

        return BookResponse.from(savedBook);
    }

    // Update book stock
    @Transactional
    public BookResponse updateStock(
            Long id, Integer stockQuantity) {

        if (stockQuantity == null || stockQuantity < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Stock quantity cannot be negative or empty");
        }

        Book book = books.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Book not found"));

        book.setStockQuantity(stockQuantity);

        Book updatedBook = books.save(book);

        return BookResponse.from(updatedBook);
    }

    // Helper method for searching
    private boolean contains(String value, String query) {

        return value != null
                && value.toLowerCase()
                        .contains(query.trim().toLowerCase());
    }
}
