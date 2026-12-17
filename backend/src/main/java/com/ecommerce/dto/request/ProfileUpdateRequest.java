package com.ecommerce.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

/** A user updating their own profile. To change the password, send both currentPassword and newPassword. */
@Data
public class ProfileUpdateRequest {
    @NotBlank(message = "Name is required")
    @Size(min = 2, max = 100, message = "Name must be 2-100 characters")
    private String name;

    @Size(max = 20, message = "Phone number is too long")
    private String phone;

    @Size(max = 255, message = "Address is too long")
    private String address;

    private String currentPassword;

    @Size(min = 6, max = 100, message = "New password must be 6-100 characters")
    private String newPassword;
}
