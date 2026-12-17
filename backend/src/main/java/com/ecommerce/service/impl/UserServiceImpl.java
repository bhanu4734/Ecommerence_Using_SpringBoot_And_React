package com.ecommerce.service.impl;

import com.ecommerce.dto.request.UserRequest;
import com.ecommerce.dto.response.UserResponse;
import com.ecommerce.entity.User;
import com.ecommerce.exception.BusinessException;
import com.ecommerce.exception.ResourceNotFoundException;
import com.ecommerce.repository.OrderRepository;
import com.ecommerce.repository.UserRepository;
import com.ecommerce.service.UserService;
import com.ecommerce.service.mapper.EntityMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static com.ecommerce.service.impl.AuthServiceImpl.blankToNull;
import static com.ecommerce.service.impl.AuthServiceImpl.normalizeEmail;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final PasswordEncoder passwordEncoder;
    private final EntityMapper mapper;

    @Override
    public UserResponse createUser(UserRequest request) {
        String email = normalizeEmail(request.getEmail());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessException("Email already registered: " + email);
        }
        if (request.getPassword() == null || request.getPassword().isBlank()) {
            throw new BusinessException("Password is required");
        }
        User user = User.builder()
                .name(request.getName().trim())
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(blankToNull(request.getPhone()))
                .address(blankToNull(request.getAddress()))
                .role(parseRole(request.getRole(), User.Role.CUSTOMER))
                .build();
        return mapper.toUser(userRepository.save(user));
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getUserById(Long id) {
        return mapper.toUser(findUser(id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAllByOrderByCreatedAtDesc().stream().map(mapper::toUser).toList();
    }

    @Override
    public UserResponse updateUser(Long id, UserRequest request, Long requesterId) {
        User user = findUser(id);
        String email = normalizeEmail(request.getEmail());
        if (!user.getEmail().equalsIgnoreCase(email) && userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessException("Email already in use: " + email);
        }
        User.Role newRole = parseRole(request.getRole(), user.getRole());
        if (user.getRole() == User.Role.ADMIN && newRole != User.Role.ADMIN) {
            if (id.equals(requesterId)) throw new BusinessException("You cannot remove your own admin role");
            if (userRepository.countByRole(User.Role.ADMIN) <= 1) throw new BusinessException("At least one admin is required");
        }
        user.setName(request.getName().trim());
        user.setEmail(email);
        user.setPhone(blankToNull(request.getPhone()));
        user.setAddress(blankToNull(request.getAddress()));
        user.setRole(newRole);
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        return mapper.toUser(userRepository.save(user));
    }

    @Override
    public void deleteUser(Long id, Long requesterId) {
        User user = findUser(id);
        if (id.equals(requesterId)) throw new BusinessException("You cannot delete your own account");
        if (user.getRole() == User.Role.ADMIN && userRepository.countByRole(User.Role.ADMIN) <= 1) {
            throw new BusinessException("At least one admin is required");
        }
        long orders = orderRepository.countByUserId(id);
        if (orders > 0) {
            throw new BusinessException("User has " + orders + " order(s) and cannot be deleted; order history must be kept");
        }
        userRepository.delete(user); // cart is removed by cascade
        log.info("Deleted user {}", id);
    }

    private User findUser(Long id) {
        return userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("User", id));
    }

    private static User.Role parseRole(String role, User.Role fallback) {
        if (role == null || role.isBlank()) return fallback;
        try {
            return User.Role.valueOf(role.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException("Invalid role: " + role);
        }
    }
}
