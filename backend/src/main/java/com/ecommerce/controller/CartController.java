package com.ecommerce.controller;

import com.ecommerce.dto.request.CartItemRequest;
import com.ecommerce.dto.request.CartItemUpdateRequest;
import com.ecommerce.dto.response.ApiResponse;
import com.ecommerce.dto.response.CartResponse;
import com.ecommerce.security.SecurityUtils;
import com.ecommerce.service.CartService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** The cart always belongs to the authenticated user; no user id is accepted from the client. */
@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
@Tag(name = "Cart", description = "The current user's shopping cart")
public class CartController {

    private final CartService cartService;

    @GetMapping
    @Operation(summary = "Get my cart")
    public ResponseEntity<ApiResponse<CartResponse>> getCart() {
        return ResponseEntity.ok(ApiResponse.success(cartService.getCartByUserId(userId())));
    }

    @PostMapping("/items")
    @Operation(summary = "Add a product to my cart")
    public ResponseEntity<ApiResponse<CartResponse>> addItem(@Valid @RequestBody CartItemRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Item added to cart", cartService.addItemToCart(userId(), request)));
    }

    @PutMapping("/items/{itemId}")
    @Operation(summary = "Change the quantity of a cart line")
    public ResponseEntity<ApiResponse<CartResponse>> updateItem(@PathVariable Long itemId,
                                                                @Valid @RequestBody CartItemUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cart updated", cartService.updateCartItem(userId(), itemId, request)));
    }

    @DeleteMapping("/items/{itemId}")
    @Operation(summary = "Remove a cart line")
    public ResponseEntity<ApiResponse<CartResponse>> removeItem(@PathVariable Long itemId) {
        return ResponseEntity.ok(ApiResponse.success("Item removed", cartService.removeItemFromCart(userId(), itemId)));
    }

    @DeleteMapping
    @Operation(summary = "Empty my cart")
    public ResponseEntity<ApiResponse<Void>> clearCart() {
        cartService.clearCart(userId());
        return ResponseEntity.ok(ApiResponse.success("Cart cleared"));
    }

    private static Long userId() {
        return SecurityUtils.currentUser().id();
    }
}
