package com.booknest.backend.service;

import com.booknest.backend.dto.QuestionRequest;
import com.booknest.backend.dto.AnswerRequest;
import com.booknest.backend.dto.QuestionResponse;
import com.booknest.backend.entity.AppUser;
import com.booknest.backend.entity.Book;
import com.booknest.backend.entity.BookQuestion;
import com.booknest.backend.repository.AppUserRepository;
import com.booknest.backend.repository.BookRepository;
import com.booknest.backend.repository.BookQuestionRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class BookQuestionService {

    private final BookQuestionRepository questionRepository;
    private final BookRepository bookRepository;
    private final AppUserRepository userRepository;

    public BookQuestionService(
            BookQuestionRepository questionRepository,
            BookRepository bookRepository,
            AppUserRepository userRepository) {

        this.questionRepository = questionRepository;
        this.bookRepository = bookRepository;
        this.userRepository = userRepository;
    }

    // Submit a new question
    @Transactional
    public QuestionResponse askQuestion(
            Long bookId,
            String username,
            QuestionRequest request) {

        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Book not found"));

        AppUser user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User not found"));

        BookQuestion question = new BookQuestion();

        question.setBook(book);
        question.setUser(user);
        question.setQuestion(request.question().strip());
        question.setCreatedAt(LocalDateTime.now());

        BookQuestion savedQuestion = questionRepository.save(question);

        return toResponse(savedQuestion);
    }

    // Get questions for a specific book
    @Transactional(readOnly = true)
    public List<QuestionResponse> getBookQuestions(Long bookId) {

        if (!bookRepository.existsById(bookId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Book not found");
        }

        return questionRepository
                .findByBook_IdOrderByCreatedAtDesc(bookId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Get all questions for admin
    @Transactional(readOnly = true)
    public List<QuestionResponse> getAllQuestions() {

        return questionRepository
                .findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Get unanswered questions
    @Transactional(readOnly = true)
    public List<QuestionResponse> getUnansweredQuestions() {

        return questionRepository
                .findByAnswerIsNullOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Answer a question
    @Transactional
    public QuestionResponse answerQuestion(
            Long questionId,
            AnswerRequest request) {

        BookQuestion question = questionRepository
                .findById(questionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Question not found"));

        question.setAnswer(request.answer().strip());
        question.setAnsweredAt(LocalDateTime.now());

        BookQuestion savedQuestion = questionRepository.save(question);

        return toResponse(savedQuestion);
    }

    // Convert Entity to DTO
    private QuestionResponse toResponse(BookQuestion question) {

        return new QuestionResponse(
                question.getId(),
                question.getBook().getId(),
                question.getBook().getTitle(),
                question.getUser().getUsername(),
                question.getQuestion(),
                question.getAnswer(),
                question.getCreatedAt(),
                question.getAnsweredAt());
    }
}