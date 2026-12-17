package com.ecommerce.repository;

import com.ecommerce.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    long countByRole(User.Role role);
    long countByRoleAndCreatedAtAfter(User.Role role, java.time.LocalDateTime since);
    List<User> findAllByOrderByCreatedAtDesc();
}
