package com.ecommerce;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = "app.seed.bulk=true")
@DirtiesContext
class BulkSeedAndAdminStatsTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private JsonNode getJson(String url, String token) throws Exception {
        var req = get(url);
        if (token != null) req.header("Authorization", "Bearer " + token);
        return json.readTree(mvc.perform(req).andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).get("data");
    }

    private String login(String email, String password) throws Exception {
        return json.readTree(mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).at("/data/token").asText();
    }

    @Test
    void bulkDataIsSeededAndStatsWork() throws Exception {
        assertThat(getJson("/api/categories", null).size()).isGreaterThanOrEqualTo(20);
        long products = getJson("/api/products?size=1", null).get("totalElements").asLong();
        assertThat(products).isGreaterThan(700);

        // Filters
        JsonNode cheap = getJson("/api/products?maxPrice=500&inStock=true&size=100", null);
        cheap.get("content").forEach(p -> {
            assertThat(p.get("price").decimalValue()).isLessThanOrEqualTo(new java.math.BigDecimal("500"));
            assertThat(p.get("stockQuantity").asInt()).isPositive();
        });

        String admin = login("admin@ecommerce.com", "admin123");
        JsonNode stats = getJson("/api/admin/stats", admin);
        assertThat(stats.get("orders").asLong()).isGreaterThan(500);
        assertThat(stats.get("customers").asLong()).isGreaterThanOrEqualTo(80);
        assertThat(stats.get("revenueByMonth").size()).isEqualTo(12);
        assertThat(stats.get("topProducts").size()).isEqualTo(5);
        assertThat(stats.get("revenue").decimalValue()).isPositive();

        JsonNode page = getJson("/api/orders?size=10&status=DELIVERED", admin);
        assertThat(page.get("content").size()).isEqualTo(10);
        page.get("content").forEach(o -> assertThat(o.get("status").asText()).isEqualTo("DELIVERED"));

        // Generated customers can log in with the documented demo password.
        String customerEmail = getJson("/api/users", admin).get(0).get("email").asText();
        if (!customerEmail.equals("admin@ecommerce.com") && !customerEmail.equals("john@example.com")) {
            login(customerEmail, "password123");
        }
        mvc.perform(get("/api/admin/stats").header("Authorization", "Bearer " + login("john@example.com", "john123")))
                .andExpect(status().isForbidden());
    }
}
