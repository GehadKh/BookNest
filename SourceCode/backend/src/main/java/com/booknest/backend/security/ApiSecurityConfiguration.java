
package com.booknest.backend.security;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;

import com.booknest.backend.dto.ErrorResponse;

import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.Map;

@Configuration
public class ApiSecurityConfiguration {

        private final ObjectMapper objectMapper;

        public ApiSecurityConfiguration(ObjectMapper objectMapper) {
                this.objectMapper = objectMapper;
        }

        @Bean
        SecurityFilterChain apiSecurity(HttpSecurity http) throws Exception {

                return http

                                // CSRF protection
                                .csrf(csrf -> csrf
                                                .csrfTokenRepository(
                                                                CookieCsrfTokenRepository.withHttpOnlyFalse()))

                                // Session management
                                .sessionManagement(session -> session
                                                .sessionCreationPolicy(
                                                                SessionCreationPolicy.IF_REQUIRED))

                                // Security exception handling
                                .exceptionHandling(exceptions -> exceptions

                                                // 401 Unauthorized
                                                .authenticationEntryPoint(
                                                                (request, response, exception) -> writeErrorResponse(
                                                                                request,
                                                                                response,
                                                                                HttpStatus.UNAUTHORIZED,
                                                                                "Authentication required"))

                                                // 403 Forbidden
                                                .accessDeniedHandler(
                                                                (request, response, exception) -> writeErrorResponse(
                                                                                request,
                                                                                response,
                                                                                HttpStatus.FORBIDDEN,
                                                                                "Access denied")))

                                // Role-based authorization rules
                                .authorizeHttpRequests(auth -> auth

                                                .dispatcherTypeMatchers(DispatcherType.ERROR)
                                                .permitAll()

                                                // Public endpoints
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/books",
                                                                "/api/books/**",
                                                                "/api/auth/csrf")
                                                .permitAll()

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/auth/register",
                                                                "/api/auth/login")
                                                .permitAll()

                                                // Admin-only endpoints
                                                .requestMatchers("/api/admin/**")
                                                .hasRole("ADMIN")

                                                // Customer-only question submission
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/books/*/questions")
                                                .hasRole("CUSTOMER")

                                                // Customer-only checkout and order history
                                                .requestMatchers(
                                                                "/api/orders",
                                                                "/api/orders/**")
                                                .hasRole("CUSTOMER")

                                                // Other endpoints require authentication
                                                .anyRequest().authenticated())

                                // Login configuration
                                .formLogin(form -> form

                                                .loginProcessingUrl("/api/auth/login")
                                                .usernameParameter("username")
                                                .passwordParameter("password")

                                                .successHandler(
                                                                (request, response, authentication) -> {

                                                                        response.setStatus(200);
                                                                        response.setContentType(
                                                                                        MediaType.APPLICATION_JSON_VALUE);

                                                                        objectMapper.writeValue(
                                                                                        response.getWriter(),
                                                                                        Map.of(
                                                                                                        "message",
                                                                                                        "Login successful",
                                                                                                        "username",
                                                                                                        authentication.getName()));
                                                                })

                                                .failureHandler(
                                                                (request, response, exception) -> writeErrorResponse(
                                                                                request,
                                                                                response,
                                                                                HttpStatus.UNAUTHORIZED,
                                                                                "Invalid username or password"))

                                                .permitAll())

                                // Logout configuration
                                .logout(logout -> logout

                                                .logoutUrl("/api/auth/logout")

                                                .logoutSuccessHandler(
                                                                (request, response, authentication) -> {

                                                                        response.setStatus(200);
                                                                        response.setContentType(
                                                                                        MediaType.APPLICATION_JSON_VALUE);

                                                                        objectMapper.writeValue(
                                                                                        response.getWriter(),
                                                                                        Map.of(
                                                                                                        "message",
                                                                                                        "Logged out successfully"));
                                                                }))

                                .build();
        }

        // Create a consistent security error response
        private void writeErrorResponse(
                        HttpServletRequest request,
                        HttpServletResponse response,
                        HttpStatus status,
                        String message) throws IOException {

                ErrorResponse errorResponse = new ErrorResponse(
                                LocalDateTime.now(),
                                status.value(),
                                status.getReasonPhrase(),
                                message,
                                request.getRequestURI(),
                                Map.of());

                response.setStatus(status.value());
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.setCharacterEncoding("UTF-8");

                objectMapper.writeValue(
                                response.getWriter(),
                                errorResponse);
        }

        // Password encryption
        @Bean
        PasswordEncoder passwordEncoder() {
                return new BCryptPasswordEncoder();
        }
}
