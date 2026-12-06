package com.booknest.backend.repository;

import com.booknest.backend.entity.BookQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookQuestionRepository
        extends JpaRepository<BookQuestion, Long> {

    List<BookQuestion> findByBook_IdOrderByCreatedAtDesc(Long bookId);

    List<BookQuestion> findAllByOrderByCreatedAtDesc();

    List<BookQuestion> findByAnswerIsNullOrderByCreatedAtDesc();
}