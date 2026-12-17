package com.ecommerce;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class EcommerceApiIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private String login(String email, String password) throws Exception {
        return body(mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())).at("/data/token").asText();
    }

    private JsonNode body(ResultActions r) throws Exception {
        return json.readTree(r.andReturn().getResponse().getContentAsString());
    }

    private ResultActions call(MockHttpServletRequestBuilder req, String token, Object payload) throws Exception {
        if (token != null) req.header("Authorization", "Bearer " + token);
        if (payload != null) req.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(payload));
        return mvc.perform(req);
    }

    @Test
    void authenticationIsEnforced() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@ecommerce.com\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized());
        call(get("/api/users"), null, null).andExpect(status().isUnauthorized());
        call(get("/api/cart"), null, null).andExpect(status().isUnauthorized());
        call(get("/api/products"), null, null).andExpect(status().isOk());

        String john = login("john@example.com", "john123");
        call(get("/api/users"), john, null).andExpect(status().isForbidden());
        call(post("/api/categories"), john, Map.of("name", "Hack")).andExpect(status().isForbidden());

        // Self-registration can never grant ADMIN.
        JsonNode reg = body(call(post("/api/auth/register"), null,
                Map.of("name", "Eve", "email", "EVE@example.com", "password", "secret1", "role", "ADMIN"))
                .andExpect(status().isCreated()));
        assertThat(reg.at("/data/user/role").asText()).isEqualTo("CUSTOMER");
        assertThat(reg.at("/data/user/email").asText()).isEqualTo("eve@example.com");
        call(post("/api/auth/register"), null,
                Map.of("name", "Eve", "email", "eve@example.com", "password", "secret1"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void adminCrudWorks() throws Exception {
        String admin = login("admin@ecommerce.com", "admin123");

        long catId = body(call(post("/api/categories"), admin, Map.of("name", "Toys"))
                .andExpect(status().isCreated())).at("/data/id").asLong();
        call(post("/api/categories"), admin, Map.of("name", "toys")).andExpect(status().isBadRequest());
        call(put("/api/categories/" + catId), admin, Map.of("name", "Electronics")).andExpect(status().isBadRequest());
        call(put("/api/categories/" + catId), admin, Map.of("name", "Toys & Games")).andExpect(status().isOk());

        long productId = body(call(post("/api/products"), admin,
                Map.of("name", "Robot", "price", 999, "categoryId", catId))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.stockQuantity").value(0))
                .andExpect(jsonPath("$.data.active").value(true))).at("/data/id").asLong();

        // A category with products cannot be deleted.
        call(delete("/api/categories/" + catId), admin, null).andExpect(status().isBadRequest());

        call(put("/api/products/" + productId), admin,
                Map.of("name", "Robot", "price", 999, "categoryId", catId, "stockQuantity", 5, "active", false))
                .andExpect(status().isOk());
        // Inactive products are hidden from the public but visible to admins.
        call(get("/api/products/" + productId), null, null).andExpect(status().isNotFound());
        call(get("/api/products?includeInactive=true&keyword=robot"), admin, null)
                .andExpect(jsonPath("$.data.totalElements").value(1));
        call(get("/api/products?includeInactive=true&keyword=robot"), null, null)
                .andExpect(jsonPath("$.data.totalElements").value(0));

        call(delete("/api/products/" + productId), admin, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.message").value("Product deleted"));
        call(delete("/api/categories/" + catId), admin, null).andExpect(status().isOk());

        // Bad sort field no longer causes a 500.
        call(get("/api/products?sortBy=password&size=1000"), null, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.size").value(100));

        // User CRUD
        long userId = body(call(post("/api/users"), admin,
                Map.of("name", "Staff", "email", "staff@example.com", "password", "staff123", "role", "ADMIN"))
                .andExpect(status().isCreated())).at("/data/id").asLong();
        call(put("/api/users/" + userId), admin,
                Map.of("name", "Staff Two", "email", "staff@example.com", "role", "CUSTOMER"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.role").value("CUSTOMER"));
        login("staff@example.com", "staff123"); // password kept when omitted on update
        call(put("/api/users/" + userId), admin, Map.of("name", "S", "email", "x", "role", "GOD"))
                .andExpect(status().isBadRequest());
        call(delete("/api/users/" + userId), admin, null).andExpect(status().isOk());
        long adminId = body(call(get("/api/auth/me"), admin, null)).at("/data/id").asLong();
        call(delete("/api/users/" + adminId), admin, null).andExpect(status().isBadRequest());
    }

    @Test
    void cartAndOrderLifecycle() throws Exception {
        String john = login("john@example.com", "john123");
        String admin = login("admin@ecommerce.com", "admin123");
        JsonNode product = body(call(get("/api/products?size=1&sortBy=price&direction=asc"), null, null)).at("/data/content/0");
        long productId = product.get("id").asLong();
        int stock = product.get("stockQuantity").asInt();

        JsonNode cart = body(call(post("/api/cart/items"), john, Map.of("productId", productId, "quantity", 2))
                .andExpect(status().isOk()));
        long itemId = cart.at("/data/items/0/id").asLong();
        call(put("/api/cart/items/" + itemId), john, Map.of("quantity", 3))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.itemCount").value(3));
        call(put("/api/cart/items/" + itemId), john, Map.of("quantity", stock + 1)).andExpect(status().isBadRequest());

        // Another user cannot touch John's cart line.
        String eve = body(call(post("/api/auth/register"), null,
                Map.of("name", "Eve", "email", "eve@example.com", "password", "secret1"))).at("/data/token").asText();
        call(delete("/api/cart/items/" + itemId), eve, null).andExpect(status().isNotFound());

        JsonNode order = body(call(post("/api/orders"), john,
                Map.of("shippingAddress", "1 Main St", "paymentMethod", "COD"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.data.paymentStatus").value("PENDING"))).get("data");
        long orderId = order.get("id").asLong();
        assertThat(order.get("totalAmount").decimalValue())
                .isEqualByComparingTo(product.get("price").decimalValue().multiply(java.math.BigDecimal.valueOf(3)));

        call(get("/api/cart"), john, null).andExpect(jsonPath("$.data.itemCount").value(0));
        call(get("/api/products/" + productId), null, null).andExpect(jsonPath("$.data.stockQuantity").value(stock - 3));
        call(get("/api/orders/" + orderId), eve, null).andExpect(status().isForbidden());
        call(put("/api/orders/" + orderId + "/cancel"), eve, null).andExpect(status().isForbidden());
        call(get("/api/orders/my"), john, null).andExpect(jsonPath("$.data.length()").value(1));

        // Invalid lifecycle jumps are rejected.
        call(put("/api/orders/" + orderId + "/status?status=DELIVERED"), admin, null).andExpect(status().isBadRequest());

        call(put("/api/orders/" + orderId + "/cancel"), john, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELLED"))
                .andExpect(jsonPath("$.data.paymentStatus").value("FAILED"));
        call(get("/api/products/" + productId), null, null).andExpect(jsonPath("$.data.stockQuantity").value(stock));
        call(put("/api/orders/" + orderId + "/cancel"), john, null).andExpect(status().isBadRequest());

        // Delivered COD order marks the payment completed.
        call(post("/api/cart/items"), john, Map.of("productId", productId, "quantity", 1)).andExpect(status().isOk());
        long order2 = body(call(post("/api/orders"), john, Map.of("shippingAddress", "1 Main St", "paymentMethod", "COD")))
                .at("/data/id").asLong();
        call(put("/api/orders/" + order2 + "/status?status=SHIPPED"), admin, null).andExpect(status().isOk());
        call(put("/api/orders/" + order2 + "/status?status=DELIVERED"), admin, null)
                .andExpect(jsonPath("$.data.paymentStatus").value("COMPLETED"));

        // John now has orders, so his account cannot be deleted.
        long johnId = body(call(get("/api/auth/me"), john, null)).at("/data/id").asLong();
        call(delete("/api/users/" + johnId), admin, null).andExpect(status().isBadRequest());
    }

    @Test
    void profileUpdate() throws Exception {
        String john = login("john@example.com", "john123");
        call(put("/api/auth/me"), john, Map.of("name", "Johnny", "newPassword", "newpass1", "currentPassword", "bad"))
                .andExpect(status().isBadRequest());
        call(put("/api/auth/me"), john, Map.of("name", "Johnny", "newPassword", "newpass1", "currentPassword", "john123"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.name").value("Johnny"));
        login("john@example.com", "newpass1");
    }
}
