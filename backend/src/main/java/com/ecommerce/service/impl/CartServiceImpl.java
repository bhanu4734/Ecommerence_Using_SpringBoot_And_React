package com.ecommerce.service.impl;

import com.ecommerce.dto.request.CartItemRequest;
import com.ecommerce.dto.request.CartItemUpdateRequest;
import com.ecommerce.dto.response.CartResponse;
import com.ecommerce.entity.Cart;
import com.ecommerce.entity.CartItem;
import com.ecommerce.entity.Product;
import com.ecommerce.entity.User;
import com.ecommerce.exception.BusinessException;
import com.ecommerce.exception.ResourceNotFoundException;
import com.ecommerce.repository.CartRepository;
import com.ecommerce.repository.ProductRepository;
import com.ecommerce.repository.UserRepository;
import com.ecommerce.service.CartService;
import com.ecommerce.service.mapper.EntityMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
public class CartServiceImpl implements CartService {

    private static final int MAX_QTY_PER_LINE = 100;

    private final CartRepository cartRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final EntityMapper mapper;

    @Override
    public CartResponse getCartByUserId(Long userId) {
        return mapper.toCart(getOrCreateCart(userId));
    }

    @Override
    public CartResponse addItemToCart(Long userId, CartItemRequest request) {
        Cart cart = getOrCreateCart(userId);
        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product", request.getProductId()));
        if (!Boolean.TRUE.equals(product.getActive())) throw new BusinessException("Product is not available");

        Optional<CartItem> existing = cart.getItems().stream()
                .filter(i -> i.getProduct().getId().equals(product.getId()))
                .findFirst();
        int newQty = existing.map(CartItem::getQuantity).orElse(0) + request.getQuantity();
        checkQuantity(product, newQty);

        if (existing.isPresent()) {
            existing.get().setQuantity(newQty);
        } else {
            cart.getItems().add(CartItem.builder().cart(cart).product(product).quantity(newQty).build());
        }
        cart.recalculateTotal();
        return mapper.toCart(cartRepository.save(cart));
    }

    @Override
    public CartResponse updateCartItem(Long userId, Long itemId, CartItemUpdateRequest request) {
        Cart cart = getOrCreateCart(userId);
        CartItem item = findItem(cart, itemId);
        checkQuantity(item.getProduct(), request.getQuantity());
        item.setQuantity(request.getQuantity());
        cart.recalculateTotal();
        return mapper.toCart(cartRepository.save(cart));
    }

    @Override
    public CartResponse removeItemFromCart(Long userId, Long itemId) {
        Cart cart = getOrCreateCart(userId);
        cart.getItems().remove(findItem(cart, itemId));
        cart.recalculateTotal();
        return mapper.toCart(cartRepository.save(cart));
    }

    @Override
    public void clearCart(Long userId) {
        Cart cart = getOrCreateCart(userId);
        cart.getItems().clear();
        cart.recalculateTotal();
        cartRepository.save(cart);
    }

    private static void checkQuantity(Product product, int qty) {
        if (qty > MAX_QTY_PER_LINE) {
            throw new BusinessException("You can add at most " + MAX_QTY_PER_LINE + " units of a product");
        }
        if (product.getStockQuantity() < qty) {
            throw new BusinessException("Insufficient stock for " + product.getName()
                    + ". Available: " + product.getStockQuantity());
        }
    }

    // Looking the item up inside the caller's own cart is what stops users touching other users' carts.
    private static CartItem findItem(Cart cart, Long itemId) {
        return cart.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Cart item", itemId));
    }

    private Cart getOrCreateCart(Long userId) {
        return cartRepository.findByUserId(userId).orElseGet(() -> {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User", userId));
            return cartRepository.save(Cart.builder().user(user).build());
        });
    }
}
