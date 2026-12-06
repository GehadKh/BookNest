package com.booknest.backend.controller;

import com.booknest.backend.dto.AnswerRequest;
import com.booknest.backend.dto.QuestionResponse;
import com.booknest.backend.service.BookQuestionService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/questions")
public class AdminQuestionController {

    private final BookQuestionService questionService;

    public AdminQuestionController(
            BookQuestionService questionService) {

        this.questionService = questionService;
    }

    // Get all questions
    @GetMapping
    public List<QuestionResponse> getAllQuestions() {

        return questionService.getAllQuestions();
    }

    // Get unanswered questions
    @GetMapping("/unanswered")
    public List<QuestionResponse> getUnansweredQuestions() {

        return questionService.getUnansweredQuestions();
    }

    // Add or update an answer
    @PatchMapping("/{questionId}/answer")
    public QuestionResponse answerQuestion(
            @PathVariable Long questionId,
            @Valid @RequestBody AnswerRequest request) {

        return questionService.answerQuestion(
                questionId,
                request);
    }
}