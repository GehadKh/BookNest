
package com.booknest.backend.controller;

import com.booknest.backend.dto.BookResponse;
import com.booknest.backend.dto.CreateBookRequest;
import com.booknest.backend.dto.UpdateStockRequest;
import com.booknest.backend.service.BookService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/books")
public class AdminBookController {

    private final BookService bookService;

    public AdminBookController(BookService bookService) {
        this.bookService = bookService;
    }

    // Display all books
    @GetMapping
    public List<BookResponse> getBooks() {
        return bookService.findBooks(null, null);
    }

    // Add a new book
    @PostMapping
    public ResponseEntity<BookResponse> addBook(
            @Valid @RequestBody CreateBookRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(bookService.addBook(request));
    }

    // Update book stock
    @PatchMapping("/{id}/stock")
    public BookResponse updateStock(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStockRequest request) {

        return bookService.updateStock(
                id, request.stockQuantity());
    }
}
