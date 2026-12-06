package com.booknest.backend.controller;

import com.booknest.backend.dto.QuestionRequest;
import com.booknest.backend.dto.QuestionResponse;
import com.booknest.backend.service.BookQuestionService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/books")
public class BookQuestionController {

    private final BookQuestionService questionService;

    public BookQuestionController(
            BookQuestionService questionService) {

        this.questionService = questionService;
    }

    // Get questions for a specific book
    @GetMapping("/{bookId}/questions")
    public List<QuestionResponse> getBookQuestions(
            @PathVariable Long bookId) {

        return questionService.getBookQuestions(bookId);
    }

    // Submit a new question
    @PostMapping("/{bookId}/questions")
    public ResponseEntity<QuestionResponse> askQuestion(
            @PathVariable Long bookId,
            @Valid @RequestBody QuestionRequest request,
            Principal principal) {

        QuestionResponse question = questionService.askQuestion(
                bookId,
                principal.getName(),
                request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(question);
    }
}