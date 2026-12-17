package com.ecommerce.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

/** Admin create/update of a user. Password is required on create and optional on update. */
@Data
public class UserRequest {
    @NotBlank(message = "Name is required")
    @Size(min = 2, max = 100, message = "Name must be 2-100 characters")
    private String name;

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    @Size(max = 255, message = "Email is too long")
    private String email;

    @Size(min = 6, max = 100, message = "Password must be 6-100 characters")
    private String password;

    @Size(max = 20, message = "Phone number is too long")
    private String phone;

    @Size(max = 255, message = "Address is too long")
    private String address;

    @Pattern(regexp = "(?i)ADMIN|CUSTOMER", message = "Role must be ADMIN or CUSTOMER")
    private String role;
}
