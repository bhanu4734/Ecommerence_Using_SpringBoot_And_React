package com.ecommerce.config;

import com.ecommerce.entity.*;
import com.ecommerce.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Generates a large, realistic demo catalog (~20 categories, ~900 products), 80 customers and ~600 orders
 * spread over the past year. Deterministic (fixed random seed) and idempotent: it only runs when the
 * catalog is still small, and it reuses categories/users that already exist.
 * Disable with SEED_BULK=false.
 */
@Component
@Order(2)
@RequiredArgsConstructor
@Slf4j
public class BulkDataSeeder implements CommandLineRunner {

    private static final int RUN_IF_PRODUCTS_BELOW = 200;
    private static final int CUSTOMERS = 80;
    private static final int ORDERS = 600;
    public static final String DEMO_CUSTOMER_PASSWORD = "password123";

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbc;

    @Value("${app.seed.enabled:true}")
    private boolean seedEnabled;

    @Value("${app.seed.bulk:true}")
    private boolean bulkEnabled;

    private final Random rnd = new Random(20261218L);

    // ── Catalog definition ──────────────────────────────────────────────────

    record Type(String name, int minPrice, int maxPrice) {}

    record Cat(String name, String description, List<String> brands, List<String> variants,
               List<String> features, List<Type> types) {}

    private static Cat cat(String name, String desc, String brands, String variants, String features, Type... types) {
        return new Cat(name, desc, List.of(brands.split(",")), List.of(variants.split(",")),
                List.of(features.split(";")), List.of(types));
    }

    private static Type t(String name, int min, int max) {
        return new Type(name, min, max);
    }

    private static final List<Cat> CATALOG = List.of(
        cat("Electronics", "Gadgets, devices, and tech accessories",
            "Sonique,Voltra,Pixelon,Auralis", "Pro,Lite,Max,Air,X2,Plus",
            "40-hour battery life;fast USB-C charging;Bluetooth 5.3 connectivity;IPX5 water resistance;premium aluminium build;2-year warranty",
            t("Wireless Earbuds", 1299, 14999), t("Bluetooth Speaker", 1499, 19999), t("Smartwatch", 2499, 34999),
            t("Power Bank", 799, 4999), t("Action Camera", 6999, 39999)),
        cat("Mobiles & Accessories", "Smartphones, cases, chargers and cables",
            "Novaphone,Zellik,Orbix,Tessa", "128GB,256GB,Slim,Rugged,Duo,Prime",
            "6.7-inch AMOLED display;50MP triple camera;5000mAh battery;65W fast charging;military-grade drop protection;braided cable",
            t("Smartphone", 11999, 89999), t("Phone Case", 299, 1999), t("Fast Charger", 499, 2999),
            t("USB-C Cable", 199, 999), t("Screen Protector", 149, 799)),
        cat("Computers & Laptops", "Laptops, monitors and peripherals",
            "Corvex,Lumina,Datavo,Keystack", "14\",16\",Pro,Studio,Gaming,Office",
            "16GB RAM;1TB NVMe SSD;IPS anti-glare panel;backlit keyboard;all-day battery;hot-swappable switches",
            t("Laptop", 34999, 149999), t("Mechanical Keyboard", 1999, 12999), t("Wireless Mouse", 499, 5999),
            t("27-inch Monitor", 11999, 44999), t("External SSD", 3499, 15999)),
        cat("Clothing", "Men's and Women's fashion",
            "Threadly,Urbanloom,Cotton Co,Northwind", "Classic,Slim Fit,Relaxed,Oversized,Essential,Heritage",
            "100% organic cotton;breathable fabric;machine washable;pre-shrunk;tailored fit;sustainably made",
            t("T-Shirt", 399, 1999), t("Hoodie", 999, 3999), t("Chinos", 999, 3499),
            t("Denim Jeans", 1299, 4999), t("Linen Shirt", 1199, 3999)),
        cat("Women's Fashion", "Ethnic and western wear, bags and more",
            "Saanvi,Maison Rue,Petalia,Indigo Lane", "Floral,Embroidered,Printed,Solid,Festive,Everyday",
            "soft rayon blend;hand-block printed;adjustable fit;lined interior;wrinkle resistant;made in India",
            t("Kurta", 699, 3999), t("Maxi Dress", 1299, 5999), t("Handbag", 999, 7999),
            t("Cardigan", 999, 3499), t("Palazzo Pants", 599, 1999)),
        cat("Footwear", "Shoes, sneakers and sandals for every day",
            "Stridex,Pacewell,Trailcraft,Solefy", "Runner,Street,Trail,Comfort,Pro,Classic",
            "cushioned midsole;breathable mesh upper;non-slip rubber outsole;lightweight build;memory foam insole;water resistant",
            t("Running Shoes", 1999, 11999), t("Sneakers", 1499, 8999), t("Loafers", 1499, 6999),
            t("Sandals", 599, 2999), t("Hiking Boots", 2999, 12999)),
        cat("Watches & Jewellery", "Timepieces and fine accessories",
            "Chronova,Aurelle,Tempo Lux,Silvera", "Classic,Chrono,Minimal,Rose Gold,Steel,Heritage",
            "sapphire crystal glass;5ATM water resistance;hypoallergenic metal;Japanese quartz movement;925 sterling silver;gift box included",
            t("Analog Watch", 1499, 24999), t("Pendant Necklace", 999, 14999), t("Stud Earrings", 499, 9999),
            t("Bracelet", 799, 8999)),
        cat("Books", "Fiction, non-fiction, and educational books",
            "Inkwell Press,Paperlane,Bluequill,Lanternhouse", "Paperback,Hardcover,Illustrated,Collector's Edition",
            "bestselling author;over 300 pages;acid-free paper;includes reading guide;translated into 20 languages;award-winning",
            t("Novel", 299, 899), t("Cookbook", 499, 1499), t("Biography", 399, 1299),
            t("Self-Help Guide", 299, 799), t("Programming Handbook", 599, 2499)),
        cat("Home & Kitchen", "Furniture, appliances, and kitchen essentials",
            "Cuisina,Hearthly,Kitchora,Ovenly", "3L,5-Piece,Premium,Compact,Deluxe,Non-Stick",
            "PFOA-free coating;dishwasher safe;stainless steel body;induction compatible;energy efficient;1-year warranty",
            t("Cookware Set", 1999, 9999), t("Chef's Knife", 699, 4999), t("Blender", 1999, 8999),
            t("Coffee Maker", 2499, 14999), t("Dinner Set", 1499, 7999)),
        cat("Furniture", "Chairs, tables, storage and beds",
            "Woodvale,Nordhaus,Oakline,Restwell", "Ergo,Compact,Solid Wood,Modern,Classic,Foldable",
            "engineered wood frame;easy 30-minute assembly;scratch-resistant finish;supports up to 120kg;high-density foam;3-year warranty",
            t("Office Chair", 4999, 24999), t("Bookshelf", 2999, 14999), t("Coffee Table", 2499, 12999),
            t("Bed Frame", 9999, 44999), t("Study Desk", 3999, 17999)),
        cat("Home Decor", "Lamps, art, cushions and rugs",
            "Lumen & Co,Casaverde,Hygga,Terracotta", "Boho,Minimal,Ceramic,Rattan,Vintage,Nordic",
            "handcrafted by artisans;warm LED light;fade-resistant colours;natural materials;easy to clean;ready to hang",
            t("Table Lamp", 899, 5999), t("Wall Art Print", 499, 3999), t("Cushion Cover Set", 399, 1999),
            t("Ceramic Vase", 499, 2999), t("Area Rug", 1499, 9999)),
        cat("Beauty & Personal Care", "Skincare, haircare and fragrances",
            "Glowery,Purelle,Dermaroot,Velvé", "Hydrating,Vitamin C,Night,SPF 50,Sensitive,Travel Size",
            "dermatologically tested;paraben free;cruelty free;suitable for all skin types;fragrance free;vegan formula",
            t("Face Serum", 399, 2499), t("Moisturizer", 299, 1999), t("Sunscreen", 299, 1299),
            t("Hair Dryer", 1299, 7999), t("Eau de Parfum", 999, 6999)),
        cat("Health & Fitness", "Home gym, supplements and wellness",
            "Fitora,Ironpeak,Zenflex,Vitalis", "Pro,Home,6mm,Adjustable,Chocolate,Unflavoured",
            "anti-slip surface;BIS certified;24g protein per serving;adjustable resistance;sweat proof;lab tested",
            t("Yoga Mat", 499, 2999), t("Dumbbell Set", 1499, 9999), t("Resistance Bands", 399, 1999),
            t("Whey Protein 1kg", 1499, 4499), t("Fitness Tracker", 1499, 7999)),
        cat("Sports & Outdoors", "Gear for cricket, football, camping and cycling",
            "Victrix,Summitra,Kickstar,Pedalon", "English Willow,Size 5,Pro,4-Person,Lightweight,Junior",
            "tournament grade;weather resistant;ergonomic grip;ultralight build;reinforced stitching;carry bag included",
            t("Cricket Bat", 999, 14999), t("Football", 499, 2999), t("Badminton Racket", 599, 5999),
            t("Camping Tent", 2999, 14999), t("Cycling Helmet", 999, 4999)),
        cat("Toys & Games", "Learning toys, puzzles and board games",
            "Playnest,Brickly,Funwise,Tinkertot", "Junior,Deluxe,500-Piece,Family,STEM,Mini",
            "non-toxic materials;ages 6 and up;develops problem solving;rechargeable battery;BIS safety certified;great for gifting",
            t("Building Blocks", 799, 5999), t("Jigsaw Puzzle", 399, 1499), t("Board Game", 599, 2999),
            t("RC Car", 1299, 6999), t("Plush Toy", 299, 1499)),
        cat("Baby Products", "Everything for little ones",
            "Cuddlebee,Tinysteps,Mamaze,Babyloom", "Newborn,Travel,Soft,Anti-Colic,Organic,Compact",
            "BPA free;pediatrician approved;ultra-soft fabric;one-hand fold;hypoallergenic;easy to sterilise",
            t("Diaper Pack", 499, 1999), t("Baby Stroller", 4999, 24999), t("Feeding Bottle Set", 399, 1999),
            t("Baby Carrier", 1499, 6999)),
        cat("Grocery & Gourmet", "Pantry staples, beverages and treats",
            "Harvestly,Leaf & Bean,Cocoara,Goldfield", "250g,500g,1kg,Organic,Classic,Premium",
            "single-origin sourced;no added preservatives;FSSAI certified;freshly packed;rich in antioxidants;resealable pack",
            t("Green Tea", 199, 899), t("Coffee Beans", 399, 1499), t("Dark Chocolate", 149, 699),
            t("Extra Virgin Olive Oil", 499, 1799), t("Basmati Rice", 299, 1299)),
        cat("Pet Supplies", "Food, beds and toys for pets",
            "Pawsome,Furrly,Tailwag,Whiskerco", "Adult,Puppy,Kitten,Large,Small,Grain Free",
            "vet recommended;real chicken first ingredient;washable cover;durable natural rubber;clumping formula;odour control",
            t("Dog Food 3kg", 899, 3999), t("Cat Litter", 399, 1499), t("Pet Bed", 999, 4999),
            t("Chew Toy", 199, 999)),
        cat("Automotive", "Car care and accessories",
            "Drivio,Motorix,Roadmate,Autoluxe", "Portable,4K,Digital,Universal,Premium,Compact",
            "plugs into 12V socket;night vision;auto shut-off;universal fit;loop recording;quick install",
            t("Car Vacuum Cleaner", 1299, 4999), t("Dash Cam", 2499, 12999), t("Tyre Inflator", 1499, 4999),
            t("Seat Cover Set", 1999, 7999)),
        cat("Stationery & Office", "Notebooks, pens, bags and desk essentials",
            "Paperkraft,Inkora,Deskwise,Scribbly", "A5,Dotted,Classic,Executive,Laptop,Mini",
            "120 GSM paper;smooth ink flow;water-resistant fabric;padded laptop sleeve;lay-flat binding;refillable",
            t("Notebook", 149, 799), t("Fountain Pen", 299, 3999), t("Desk Organizer", 399, 1999),
            t("Backpack", 999, 4999)),
        cat("Musical Instruments", "Guitars, keyboards and studio gear",
            "Melodia,Strumwell,Keynote,Echoform", "Acoustic,Beginner,Pro,61-Key,Concert,Studio",
            "solid spruce top;includes gig bag;touch-sensitive keys;studio-grade drivers;pre-tuned;learning app access",
            t("Acoustic Guitar", 3999, 19999), t("Keyboard Piano", 4999, 29999), t("Ukulele", 1499, 5999),
            t("Studio Headphones", 2499, 14999)),
        cat("Garden & Outdoor", "Planters, tools and outdoor living",
            "Greenroot,Bloomfield,Terrova,Sunpatch", "Ceramic,Balcony,Solar,Heavy Duty,Set of 3,Compact",
            "UV resistant;rust-proof steel;drainage hole included;solar powered;foldable design;weatherproof",
            t("Planter", 399, 2999), t("Garden Tool Set", 699, 3499), t("Garden Hose", 799, 2999),
            t("Solar String Lights", 499, 2499))
    );

    private static final List<String> BOOK_ADJ = List.of("Silent", "Hidden", "Last", "Golden", "Midnight", "Forgotten",
            "Burning", "Quiet", "Endless", "Crimson", "Wandering", "Distant");
    private static final List<String> BOOK_NOUN = List.of("Harbor", "Orchard", "River", "Kingdom", "Garden", "Compass",
            "Monsoon", "Lighthouse", "Letters", "Horizon", "Library", "Valley");

    private static final List<String> FIRST = List.of("Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh",
            "Krishna", "Ishaan", "Rohan", "Ananya", "Diya", "Aadhya", "Saanvi", "Pari", "Anika", "Navya", "Myra",
            "Kavya", "Meera", "Rahul", "Priya", "Neha", "Karan", "Sneha", "Vikram", "Pooja", "Amit", "Riya", "Nikhil");
    private static final List<String> LAST = List.of("Sharma", "Verma", "Patel", "Reddy", "Iyer", "Nair", "Gupta",
            "Singh", "Kumar", "Das", "Menon", "Joshi", "Rao", "Kapoor", "Mehta", "Chopra", "Bose", "Pillai");
    private static final List<String> CITIES = List.of("Mumbai, Maharashtra 400001", "Bengaluru, Karnataka 560001",
            "Hyderabad, Telangana 500001", "Chennai, Tamil Nadu 600001", "Pune, Maharashtra 411001",
            "Delhi 110001", "Kolkata, West Bengal 700001", "Ahmedabad, Gujarat 380001", "Jaipur, Rajasthan 302001",
            "Kochi, Kerala 682001", "Lucknow, Uttar Pradesh 226001", "Chandigarh 160017");
    private static final List<String> STREETS = List.of("MG Road", "Park Street", "Residency Road", "Brigade Road",
            "Linking Road", "Anna Salai", "FC Road", "Banjara Hills Rd 12", "Sector 17", "Marine Drive");

    // ── Runner ─────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public void run(String... args) {
        if (!seedEnabled || !bulkEnabled) return;
        if (productRepository.count() >= RUN_IF_PRODUCTS_BELOW) {
            log.info("Bulk demo data already present. Skipping.");
            return;
        }
        long start = System.currentTimeMillis();
        log.info("Generating bulk demo data (this runs once)...");

        List<Product> products = seedCatalog();
        List<User> customers = seedCustomers();
        int orders = seedOrders(customers, products);

        log.info("Bulk demo data ready in {} ms: {} categories, {} products, {} users, {} orders",
                System.currentTimeMillis() - start, categoryRepository.count(), productRepository.count(),
                userRepository.count(), orders);
    }

    private List<Product> seedCatalog() {
        Map<String, Category> existing = categoryRepository.findAll().stream()
                .collect(Collectors.toMap(c -> c.getName().toLowerCase(), Function.identity()));
        Set<String> existingNames = productRepository.findAll().stream()
                .map(p -> p.getName().toLowerCase()).collect(Collectors.toSet());

        List<Product> created = new ArrayList<>();
        for (Cat def : CATALOG) {
            Category category = existing.computeIfAbsent(def.name().toLowerCase(), k ->
                    categoryRepository.save(Category.builder().name(def.name()).description(def.description()).build()));

            for (Type type : def.types()) {
                for (String brand : def.brands()) {
                    for (String variant : pick(def.variants(), 2)) {
                        String name = def.name().equals("Books")
                                ? "The " + any(BOOK_ADJ) + " " + any(BOOK_NOUN) + " (" + type.name() + ", " + variant + ")"
                                : brand + " " + type.name() + " " + variant;
                        if (!existingNames.add(name.toLowerCase())) continue;

                        int stockRoll = rnd.nextInt(100);
                        int stock = stockRoll < 5 ? 0 : stockRoll < 15 ? 1 + rnd.nextInt(5) : 10 + rnd.nextInt(240);
                        created.add(Product.builder()
                                .name(name)
                                .brand(brand)
                                .description(describe(def, type, brand, variant))
                                .price(price(type))
                                .stockQuantity(stock)
                                .active(rnd.nextInt(100) >= 3)
                                .category(category)
                                .build());
                    }
                }
            }
        }
        return productRepository.saveAll(created);
    }

    private List<User> seedCustomers() {
        String hash = passwordEncoder.encode(DEMO_CUSTOMER_PASSWORD); // one hash for all demo customers (fast)
        List<User> users = new ArrayList<>();
        Set<String> emails = new HashSet<>();
        for (int i = 0; users.size() < CUSTOMERS && i < CUSTOMERS * 3; i++) {
            String first = any(FIRST), last = any(LAST);
            String email = (first + "." + last + (i % 7 == 0 ? "" : String.valueOf(i))).toLowerCase() + "@example.com";
            if (!emails.add(email) || userRepository.existsByEmailIgnoreCase(email)) continue;
            users.add(User.builder()
                    .name(first + " " + last)
                    .email(email)
                    .password(hash)
                    .phone("9" + (100000000 + rnd.nextInt(899999999)))
                    .address((1 + rnd.nextInt(250)) + ", " + any(STREETS) + ", " + any(CITIES))
                    .role(User.Role.CUSTOMER)
                    .build());
        }
        List<User> saved = userRepository.saveAll(users);

        // Spread sign-up dates over the past ~14 months.
        LocalDateTime now = LocalDateTime.now();
        jdbc.batchUpdate("UPDATE users SET created_at = ?, updated_at = ? WHERE id = ?",
                saved.stream().map(u -> {
                    Timestamp ts = Timestamp.valueOf(now.minusDays(30 + rnd.nextInt(400)).minusMinutes(rnd.nextInt(1440)));
                    return new Object[]{ts, ts, u.getId()};
                }).toList());
        return saved;
    }

    private int seedOrders(List<User> customers, List<Product> products) {
        if (customers.isEmpty()) return 0;
        List<Product> sellable = new ArrayList<>(products.stream().filter(Product::getActive).toList());
        if (sellable.isEmpty()) return 0;
        Payment.PaymentMethod[] methods = Payment.PaymentMethod.values();
        LocalDateTime now = LocalDateTime.now();

        List<com.ecommerce.entity.Order> orders = new ArrayList<>();
        List<LocalDateTime> dates = new ArrayList<>();
        for (int n = 0; n < ORDERS; n++) {
            // Recent days get more orders, so the dashboard shows growth.
            int daysAgo = (int) Math.floor(Math.pow(rnd.nextDouble(), 1.6) * 365);
            LocalDateTime createdAt = now.minusDays(daysAgo).minusMinutes(rnd.nextInt(1440));
            User user = any(customers);

            com.ecommerce.entity.Order.OrderStatus status = statusFor(daysAgo);
            com.ecommerce.entity.Order order = com.ecommerce.entity.Order.builder()
                    .user(user).status(status).shippingAddress(user.getAddress()).build();

            List<OrderItem> items = new ArrayList<>();
            BigDecimal total = BigDecimal.ZERO;
            Set<Long> used = new HashSet<>();
            int lines = 1 + (int) Math.floor(Math.pow(rnd.nextDouble(), 2) * 4);
            for (int l = 0; l < lines; l++) {
                Product p = any(sellable);
                if (!used.add(p.getId())) continue;
                int qty = 1 + (rnd.nextInt(10) == 0 ? rnd.nextInt(3) : 0);
                if (status != com.ecommerce.entity.Order.OrderStatus.CANCELLED) {
                    if (p.getStockQuantity() < qty) continue;
                    p.setStockQuantity(p.getStockQuantity() - qty);
                }
                items.add(OrderItem.builder().order(order).product(p).quantity(qty).unitPrice(p.getPrice()).build());
                total = total.add(p.getPrice().multiply(BigDecimal.valueOf(qty)));
            }
            if (items.isEmpty()) continue;
            order.setItems(items);
            order.setTotalAmount(total);

            Payment.PaymentMethod method = rnd.nextInt(100) < 22 ? Payment.PaymentMethod.COD : methods[rnd.nextInt(methods.length - 1)];
            order.setPayment(Payment.builder()
                    .order(order).amount(total).method(method)
                    .status(paymentStatusFor(status, method))
                    .transactionId("TXN-" + Long.toHexString(rnd.nextLong()).toUpperCase().substring(0, 12))
                    .build());
            orders.add(order);
            dates.add(createdAt);
        }

        List<com.ecommerce.entity.Order> saved = orderRepository.saveAll(orders);
        productRepository.saveAll(products); // persist reduced stock
        orderRepository.flush();

        List<Object[]> orderDates = new ArrayList<>();
        List<Object[]> paymentDates = new ArrayList<>();
        for (int i = 0; i < saved.size(); i++) {
            LocalDateTime created = dates.get(i);
            Timestamp c = Timestamp.valueOf(created);
            LocalDateTime updated = created.plusHours(rnd.nextInt(72));
            Timestamp u = Timestamp.valueOf(updated.isAfter(now) ? now : updated);
            orderDates.add(new Object[]{c, u, saved.get(i).getId()});
            paymentDates.add(new Object[]{c, saved.get(i).getId()});
        }
        jdbc.batchUpdate("UPDATE orders SET created_at = ?, updated_at = ? WHERE id = ?", orderDates);
        jdbc.batchUpdate("UPDATE payments SET created_at = ? WHERE order_id = ?", paymentDates);
        return saved.size();
    }

    // ── Helpers ────────────────────────────────────────────────────────────

    private com.ecommerce.entity.Order.OrderStatus statusFor(int daysAgo) {
        int r = rnd.nextInt(100);
        if (r < 7) return com.ecommerce.entity.Order.OrderStatus.CANCELLED;
        if (daysAgo > 10) return com.ecommerce.entity.Order.OrderStatus.DELIVERED;
        if (daysAgo > 5) return r < 60 ? com.ecommerce.entity.Order.OrderStatus.DELIVERED : com.ecommerce.entity.Order.OrderStatus.SHIPPED;
        if (daysAgo > 2) return r < 50 ? com.ecommerce.entity.Order.OrderStatus.SHIPPED : com.ecommerce.entity.Order.OrderStatus.PROCESSING;
        return r < 50 ? com.ecommerce.entity.Order.OrderStatus.CONFIRMED : com.ecommerce.entity.Order.OrderStatus.PENDING;
    }

    private static Payment.PaymentStatus paymentStatusFor(com.ecommerce.entity.Order.OrderStatus status, Payment.PaymentMethod method) {
        boolean cod = method == Payment.PaymentMethod.COD;
        return switch (status) {
            case CANCELLED -> cod ? Payment.PaymentStatus.FAILED : Payment.PaymentStatus.REFUNDED;
            case DELIVERED -> Payment.PaymentStatus.COMPLETED;
            default -> cod ? Payment.PaymentStatus.PENDING : Payment.PaymentStatus.COMPLETED;
        };
    }

    private BigDecimal price(Type type) {
        int raw = type.minPrice() + rnd.nextInt(Math.max(1, type.maxPrice() - type.minPrice()));
        int rounded = raw < 1000 ? (raw / 50) * 50 + 49 : (raw / 100) * 100 + 99; // ₹1,499-style prices
        return BigDecimal.valueOf(Math.max(rounded, 99));
    }

    private String describe(Cat def, Type type, String brand, String variant) {
        List<String> f = pick(def.features(), 3);
        return brand + " " + type.name() + " (" + variant + ") with " + f.get(0) + ", " + f.get(1) + " and " + f.get(2)
                + ". Designed for everyday use and backed by " + brand + "'s quality promise.";
    }

    private <T> T any(List<T> list) {
        return list.get(rnd.nextInt(list.size()));
    }

    private <T> List<T> pick(List<T> list, int n) {
        List<T> copy = new ArrayList<>(list);
        Collections.shuffle(copy, rnd);
        return copy.subList(0, Math.min(n, copy.size()));
    }
}
