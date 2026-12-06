package com.booknest.backend.service;

import com.booknest.backend.dto.CheckoutRequest;
import com.booknest.backend.dto.OrderResponse;
import com.booknest.backend.entity.AppUser;
import com.booknest.backend.entity.Book;
import com.booknest.backend.entity.Order;
import com.booknest.backend.entity.OrderItem;
import com.booknest.backend.repository.AppUserRepository;
import com.booknest.backend.repository.BookRepository;
import com.booknest.backend.repository.OrderItemRepository;
import com.booknest.backend.repository.OrderRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final BookRepository bookRepository;
    private final AppUserRepository appUserRepository;

    public OrderService(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            BookRepository bookRepository,
            AppUserRepository appUserRepository) {

        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.bookRepository = bookRepository;
        this.appUserRepository = appUserRepository;
    }

    // Create a new order
    @Transactional
    public OrderResponse checkout(
            String username,
            CheckoutRequest request) {

        AppUser user = appUserRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User not found"));

        if (request == null || request.items() == null
                || request.items().isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cart cannot be empty");
        }

        // Combine duplicate books and sort IDs
        Map<Long, Integer> quantities = new TreeMap<>();

        for (CheckoutRequest.CheckoutItem item : request.items()) {

            if (item == null || item.bookId() == null
                    || item.bookId() <= 0
                    || item.quantity() == null
                    || item.quantity() <= 0) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid cart item");
            }

            try {
                quantities.merge(
                        item.bookId(),
                        item.quantity(),
                        (oldQuantity, newQuantity) -> Math.addExact(oldQuantity, newQuantity));

            } catch (ArithmeticException ex) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid quantity");
            }
        }

        List<OrderItem> orderItems = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;

        // Validate books and available stock
        for (Map.Entry<Long, Integer> entry : quantities.entrySet()) {

            Book book = bookRepository.findByIdForUpdate(entry.getKey())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Book not found: " + entry.getKey()));

            int quantity = entry.getValue();

            if (book.getStockQuantity() == null
                    || book.getStockQuantity() < quantity) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Not enough stock for: " + book.getTitle());
            }

            BigDecimal unitPrice = book.getPrice();

            if (unitPrice == null || unitPrice.signum() < 0) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Invalid price for: " + book.getTitle());
            }

            // Create order item
            OrderItem orderItem = new OrderItem();

            orderItem.setBook(book);
            orderItem.setBookTitle(book.getTitle());
            orderItem.setBookAuthor(book.getAuthor());
            orderItem.setQuantity(quantity);
            orderItem.setUnitPrice(unitPrice);

            orderItems.add(orderItem);

            // Calculate total price
            total = total.add(
                    unitPrice.multiply(
                            BigDecimal.valueOf(quantity)));

            // Reduce available stock
            book.setStockQuantity(
                    book.getStockQuantity() - quantity);
        }

        // Create and save the order
        Order order = new Order();

        order.setUserId(user.getId());
        order.setOrderDate(LocalDateTime.now());
        order.setStatus("PLACED");
        order.setTotal(total);

        Order savedOrder = orderRepository.save(order);

        // Connect order items to the saved order
        for (OrderItem item : orderItems) {
            item.setOrder(savedOrder);
        }

        orderItemRepository.saveAll(orderItems);

        return toResponse(savedOrder, orderItems);
    }

    // Retrieve the current user's order history
    @Transactional(readOnly = true)
    public List<OrderResponse> getMyOrders(String username) {

        AppUser user = appUserRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User not found"));

        return orderRepository
                .findByUserIdOrderByOrderDateDesc(user.getId())
                .stream()
                .map(order -> toResponse(
                        order,
                        orderItemRepository
                                .findByOrder_IdOrderByIdAsc(
                                        order.getId())))
                .toList();
    }

    // Convert Order entity to OrderResponse DTO
    private OrderResponse toResponse(
            Order order,
            List<OrderItem> items) {

        List<OrderResponse.OrderItemResponse> itemResponses = items.stream()
                .map(item -> new OrderResponse.OrderItemResponse(
                        item.getBook().getId(),
                        item.getBookTitle(),
                        item.getBookAuthor(),
                        item.getQuantity(),
                        item.getUnitPrice(),
                        item.getUnitPrice().multiply(
                                BigDecimal.valueOf(
                                        item.getQuantity()))))
                .toList();

        return new OrderResponse(
                order.getId(),
                order.getOrderDate(),
                order.getStatus(),
                order.getTotal(),
                itemResponses);
    }
}