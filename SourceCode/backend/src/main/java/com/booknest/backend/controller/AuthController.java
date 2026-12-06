
package com.booknest.backend.controller;

import com.booknest.backend.dto.RegisterRequest;
import com.booknest.backend.entity.AppUser;
import com.booknest.backend.service.AuthService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    // Get CSRF token before sending POST requests
    @GetMapping("/csrf")
    public CsrfToken csrf(CsrfToken csrfToken) {
        return csrfToken;
    }

    // Register a new customer
    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(
            @Valid @RequestBody RegisterRequest request) {

        AppUser user = authService.register(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(
                Map.of(
                        "id", user.getId(),
                        "username", user.getUsername(),
                        "email", user.getEmail(),
                        "role", user.getRole(),
                        "message", "Account created successfully"));
    }

    // Check authenticated user and role
    @GetMapping("/check")
    public ResponseEntity<Map<String, String>> checkLogin(
            Authentication authentication) {

        String role = authentication.getAuthorities()
                .stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"))
                        ? "ADMIN"
                        : "CUSTOMER";

        return ResponseEntity.ok(
                Map.of(
                        "username", authentication.getName(),
                        "role", role,
                        "message", "Login successful"));
    }
}
