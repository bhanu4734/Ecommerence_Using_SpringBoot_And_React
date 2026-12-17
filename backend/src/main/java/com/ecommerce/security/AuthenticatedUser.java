package com.ecommerce.security;

import com.ecommerce.entity.User;

/** Lightweight principal stored in the SecurityContext for the current request. */
public record AuthenticatedUser(Long id, String email, User.Role role) {
    public boolean isAdmin() {
        return role == User.Role.ADMIN;
    }
}
