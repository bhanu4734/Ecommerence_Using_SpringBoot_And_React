package com.ecommerce.service.art;

import com.ecommerce.entity.Product;
import com.ecommerce.exception.ResourceNotFoundException;
import com.ecommerce.repository.ProductRepository;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.CRC32;

/**
 * Draws a product illustration as SVG: a studio backdrop, a soft floor shadow and a drawing of the
 * product type (from classpath:product-art/*.svg), coloured per product. Output is deterministic,
 * so the same product always gets the same picture.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ProductArtService {

    public static final String URL_PREFIX = "/api/products/";
    public static final String URL_SUFFIX = "/image.svg";

    private final ProductRepository productRepository;

    public static String urlFor(Long productId) {
        return URL_PREFIX + productId + URL_SUFFIX;
    }

    // ── Colours ────────────────────────────────────────────────────────────

    record Palette(String c1, String c2, String c3) {}

    private static final Map<String, Palette> P = new LinkedHashMap<>();
    static {
        P.put("charcoal", new Palette("#3d3a37", "#262422", "#5d5955"));
        P.put("navy", new Palette("#2f4a6d", "#1f3350", "#4d6d96"));
        P.put("sage", new Palette("#8ba688", "#668263", "#b3c8b0"));
        P.put("terracotta", new Palette("#c9673e", "#a14d2a", "#e28c64"));
        P.put("cream", new Palette("#ece2cf", "#cfbf9f", "#f8f2e6"));
        P.put("sand", new Palette("#d6b98c", "#b39565", "#ead5b2"));
        P.put("plum", new Palette("#6e3f5c", "#4f2b42", "#91607f"));
        P.put("forest", new Palette("#3f6b4f", "#2b4d38", "#5f8c6e"));
        P.put("sky", new Palette("#7fa8c9", "#5c86a8", "#a9c7df"));
        P.put("mustard", new Palette("#d9a63a", "#b2852a", "#eec66c"));
        P.put("coral", new Palette("#e07a6a", "#bd5a4b", "#f2a397"));
        P.put("blush", new Palette("#e8b4b0", "#cc918c", "#f6d3cf"));
        P.put("teal", new Palette("#2f7f7a", "#1f5f5b", "#53a39c"));
        P.put("white", new Palette("#f2efe9", "#d2ccc2", "#ffffff"));
        P.put("black", new Palette("#2c2a2a", "#141313", "#4a4746"));
        P.put("red", new Palette("#b8402f", "#8d2e21", "#d8654f"));
        P.put("lilac", new Palette("#b4a2d4", "#9180b5", "#d4c8ea"));
        P.put("denim", new Palette("#4a6890", "#34507a", "#6f8db3"));
        P.put("indigo", new Palette("#2f3f66", "#212d4c", "#4c5e8a"));
        P.put("lightdenim", new Palette("#7c9cc4", "#5c7ea8", "#a5bfde"));
        P.put("tan", new Palette("#b07a4a", "#875a33", "#cf9c6c"));
        P.put("brown", new Palette("#7a4e32", "#573722", "#9c6c4b"));
        P.put("burgundy", new Palette("#7a2e38", "#561f27", "#9c4a55"));
        P.put("olive", new Palette("#7a8a33", "#55621f", "#a5b35a"));
        P.put("khaki", new Palette("#a89a6e", "#857852", "#c6b98f"));
        P.put("natural", new Palette("#d9a66b", "#b07c46", "#efc795"));
    }

    private static final List<String> ALL = List.of("charcoal", "navy", "sage", "terracotta", "cream", "sand", "plum",
            "forest", "sky", "mustard", "coral", "blush", "teal", "white", "black", "red", "lilac");
    private static final List<String> TECH = List.of("charcoal", "navy", "white", "sky", "sage", "black", "teal", "coral", "plum", "sand");
    private static final List<String> LEATHER = List.of("tan", "brown", "black", "burgundy");
    private static final List<String> PASTEL = List.of("blush", "sky", "sage", "cream", "lilac", "mustard");
    private static final List<String> ACCENTS = List.of("terracotta", "mustard", "teal", "coral", "sky", "sage", "red", "plum", "lilac");
    private static final List<String> BACKDROPS = List.of("#f1ece4", "#ebe7df", "#e8ece6", "#e7eaee", "#f3e9e2", "#ede7ee", "#f2eddf", "#e5ece9");

    private static final Map<String, String[]> METALS = Map.of(
            "gold", new String[]{"#d4a84b", "#a8802f", "#f3dc96"},
            "silver", new String[]{"#c9ccd1", "#8f959d", "#f4f5f7"},
            "rose", new String[]{"#dea58b", "#b57c64", "#f6d4c4"});

    // ── Shapes: which drawing a product gets, matched on its name ─────────────

    record Shape(String template, Pattern match, List<String> palettes, String transform) {}

    private static Shape s(String template, String regex, List<String> palettes) {
        return new Shape(template, Pattern.compile(regex, Pattern.CASE_INSENSITIVE), palettes, null);
    }

    private static final List<Shape> SHAPES = List.of(
        s("headphones", "headphone", TECH),
        s("earbuds", "earbud|airpod", TECH),
        s("speaker", "speaker", TECH),
        s("smartwatch", "smart ?watch", TECH),
        s("tracker", "fitness tracker|fitness band", TECH),
        s("powerbank", "power ?bank", TECH),
        s("dashcam", "dash ?cam", List.of("black", "charcoal", "navy")),
        s("actioncam", "camera", TECH),
        s("phonecase", "phone case|phone cover", ALL),
        s("screenprotector", "screen protector|tempered glass", TECH),
        s("charger", "charger|adapter", TECH),
        s("cable", "cable", TECH),
        s("notebook", "notebook|journal|diary", ALL),
        s("backpack", "backpack|rucksack", ALL),
        s("piano", "piano|keyboard piano|synth", List.of("black", "charcoal", "white", "navy")),
        s("keyboard", "keyboard", TECH),
        s("mouse", "\\bmouse\\b", TECH),
        s("monitor", "monitor|display", TECH),
        s("ssd", "\\bssd\\b|hard drive|pen drive", TECH),
        s("laptop", "laptop|macbook|ultrabook", List.of("charcoal", "white", "navy", "sky", "black", "sand")),
        s("phone", "phone|mobile", TECH),
        s("tshirt", "t-?shirt|\\btee\\b", ALL),
        s("hoodie", "hoodie|sweatshirt", ALL),
        s("jeans", "jeans|denim", List.of("denim", "indigo", "lightdenim", "black")),
        s("palazzo", "palazzo", ALL),
        s("pants", "chino|trouser|pants", List.of("sand", "khaki", "navy", "charcoal", "olive", "forest", "cream")),
        s("cardigan", "cardigan|sweater|jumper", ALL),
        s("kurta", "kurta|kurti|tunic", ALL),
        s("dress", "dress|gown", ALL),
        s("handbag", "handbag|tote|purse", List.of("tan", "brown", "black", "burgundy", "cream", "sage", "blush", "mustard")),
        s("shirt", "shirt", ALL),
        s("runningshoe", "running|sports shoe|trainer", ALL),
        s("sneaker", "sneaker", ALL),
        s("loafer", "loafer|oxford|derby", LEATHER),
        s("sandal", "sandal|slipper|flip", List.of("tan", "brown", "black", "sand", "terracotta")),
        s("boots", "boot", List.of("tan", "brown", "olive", "black", "khaki")),
        s("necklace", "necklace|pendant|chain", ALL),
        s("earrings", "earring", ALL),
        s("bracelet", "bracelet|bangle", ALL),
        s("watch", "watch", LEATHER),
        s("bookshelf", "bookshelf|bookcase", ALL),
        s("book", "novel|cookbook|biography|self-help|handbook|\\bguide\\b", ALL),
        s("cookware", "cookware|saucepan|\\bpot\\b|kadai|pan set", List.of("charcoal", "black", "red", "teal", "sage", "cream", "navy")),
        s("knife", "knife", List.of("black", "charcoal", "brown", "navy")),
        s("blender", "blender|mixer|juicer", TECH),
        s("coffeemaker", "coffee maker|espresso", TECH),
        s("coffeetable", "coffee table|side table", ALL),
        s("coffeebag", "coffee", ALL),
        s("dinnerset", "dinner set|plate|crockery", ALL),
        s("officechair", "chair", List.of("charcoal", "black", "navy", "sage", "terracotta", "cream")),
        s("petbed", "pet bed|dog bed|cat bed", ALL),
        s("bed", "\\bbed\\b|mattress", ALL),
        s("organizer", "organi[sz]er|pen stand|desk tidy", ALL),
        s("desk", "desk|table", ALL),
        s("lamp", "lamp", ALL),
        s("artprint", "art|print|poster|painting", ALL),
        s("cushion", "cushion|pillow", ALL),
        s("vase", "vase", ALL),
        s("rug", "\\brug\\b|carpet|mat\\b(?<!yoga mat)", ALL),
        s("serum", "serum|\\boil\\b(?!.*olive)|drops", List.of("mustard", "terracotta", "sky", "blush", "sage", "plum", "lilac")),
        s("jar", "moisturi[sz]er|cream|balm", PASTEL),
        s("tube", "sunscreen|lotion|face wash|cleanser", PASTEL),
        s("hairdryer", "hair ?dryer|straightener", ALL),
        s("perfume", "parfum|perfume|cologne|fragrance", List.of("blush", "mustard", "sky", "lilac", "sage", "coral", "plum")),
        s("yogamat", "yoga mat|exercise mat", ALL),
        s("dumbbells", "dumbbell|kettlebell", List.of("black", "charcoal", "navy", "teal", "coral", "sage")),
        s("bands", "resistance band|band", ALL),
        s("protein", "protein|whey|supplement", ALL),
        s("cricketbat", "cricket|bat\\b", List.of("natural")),
        s("football", "football|soccer|\\bball\\b", ALL),
        s("racket", "racket|racquet|badminton|tennis", ALL),
        s("tent", "tent", ALL),
        s("helmet", "helmet", ALL),
        s("blocks", "block|brick|lego", ALL),
        s("puzzle", "puzzle", ALL),
        s("boardgame", "board game|game", ALL),
        s("rccar", "rc car|remote control|toy car", ALL),
        s("plush", "plush|teddy|soft toy", List.of("sand", "tan", "cream", "blush", "brown", "sky")),
        s("diapers", "diaper|nappy|wipes", PASTEL),
        s("stroller", "stroller|pram", ALL),
        s("bottles", "bottle", PASTEL),
        s("carrier", "carrier", ALL),
        s("tea", "\\btea\\b", List.of("sage", "forest", "teal", "mustard", "red", "navy", "plum")),
        s("chocolate", "chocolate|cocoa", List.of("red", "navy", "forest", "plum", "mustard", "terracotta", "teal")),
        s("oil", "olive oil|\\boil\\b", List.of("olive", "forest", "mustard")),
        s("rice", "rice|flour|atta|grain", ALL),
        s("petfood", "dog food|cat food|pet food", ALL),
        s("litter", "litter", ALL),
        s("bone", "chew|bone", ALL),
        s("carvac", "vacuum", TECH),
        s("inflator", "inflator|compressor|pump", TECH),
        s("seatcover", "seat cover", List.of("black", "charcoal", "tan", "brown", "navy", "burgundy")),
        s("pen", "\\bpen\\b|fountain", List.of("black", "navy", "burgundy", "forest", "teal", "charcoal")),
        new Shape("guitar", Pattern.compile("ukulele", Pattern.CASE_INSENSITIVE), List.of("natural", "tan", "terracotta", "black", "sky"), "translate(75 150) scale(.75)"),
        s("guitar", "guitar", List.of("natural", "tan", "brown", "black", "burgundy")),
        s("planter", "planter|\\bpot\\b|plant", List.of("terracotta", "cream", "white", "sage", "charcoal", "sand")),
        s("gardentools", "garden tool|trowel|shovel|pruner", ALL),
        s("hose", "hose", List.of("forest", "teal", "mustard", "coral", "navy", "sage")),
        s("stringlights", "light|lantern", List.of("black", "charcoal", "forest"))
    );

    private static final Map<String, String> CATEGORY_FALLBACK = Map.of(
            "books", "book");

    // ── Templates ──────────────────────────────────────────────────────────

    record Template(String body, int shadow) {}

    private static final Pattern SHADOW = Pattern.compile("<!--\\s*shadow:(\\d+)\\s*-->");
    private static final Pattern TOKEN = Pattern.compile("\\{\\{(\\w+)}}");
    private static final Pattern BOOK_NAME = Pattern.compile("^(The \\S+) (\\S+) \\((.+?), (.+)\\)$");

    private final Map<String, Template> templates = new HashMap<>();

    @PostConstruct
    void loadTemplates() throws IOException {
        Resource[] resources = new PathMatchingResourcePatternResolver().getResources("classpath*:product-art/*.svg");
        for (Resource r : resources) {
            String name = Objects.requireNonNull(r.getFilename()).replace(".svg", "");
            try (InputStream in = r.getInputStream()) {
                String body = new String(in.readAllBytes(), StandardCharsets.UTF_8);
                Matcher m = SHADOW.matcher(body);
                int shadow = m.find() ? Integer.parseInt(m.group(1)) : 200;
                templates.put(name, new Template(SHADOW.matcher(body).replaceFirst("").trim(), shadow));
            }
        }
        log.info("Loaded {} product illustration templates", templates.size());
    }

    @Transactional(readOnly = true)
    public String renderForProduct(Long id) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
        return render(p.getName(), p.getBrand(), p.getCategory() != null ? p.getCategory().getName() : "");
    }

    /** Renders the illustration for a product name, brand and category. */
    public String render(String name, String brand, String category) {
        String safeName = name == null ? "" : name;
        Shape shape = pickShape(safeName, category);
        Template tpl = templates.getOrDefault(shape == null ? "box" : shape.template(), templates.get("box"));
        if (tpl == null) throw new IllegalStateException("No product illustration templates found");

        List<String> palettes = shape == null ? ALL : shape.palettes();
        Palette main = P.get(palettes.get(hash(safeName, "main") % palettes.size()));
        String accentName = ACCENTS.get(hash(safeName, "accent") % ACCENTS.size());
        if (P.get(accentName).equals(main)) accentName = ACCENTS.get((ACCENTS.indexOf(accentName) + 1) % ACCENTS.size());
        Palette acc = P.get(accentName);
        String[] metal = metalFor(safeName);
        String bg = BACKDROPS.get(hash(safeName, "bg") % BACKDROPS.size());

        Map<String, String> v = new HashMap<>();
        v.put("c1", main.c1()); v.put("c2", main.c2()); v.put("c3", main.c3());
        v.put("a1", acc.c1()); v.put("a2", acc.c2()); v.put("a3", acc.c3());
        v.put("g1", metal[0]); v.put("g2", metal[1]); v.put("g3", metal[2]);
        v.put("k1", "#26252a"); v.put("k2", "#17161a"); v.put("k3", "#3c3b42");
        v.put("w1", "#fbf9f5"); v.put("w2", "#e4ded3");
        v.put("s1", "#cfd4da"); v.put("s2", "#98a0aa"); v.put("s3", "#f4f6f8");
        v.put("d1", "#b88656"); v.put("d2", "#8c603a"); v.put("d3", "#dbb084");
        v.put("bg", bg);
        String brandText = brand == null || brand.isBlank() ? firstWord(safeName) : brand.trim();
        v.put("brand", esc(brandText));
        v.put("BRAND", esc(brandText.toUpperCase(Locale.ROOT)));
        bookText(safeName, category, v);

        String body = fill(tpl.body(), v);
        if (shape != null && shape.transform() != null) {
            body = "<g transform=\"" + shape.transform() + "\">" + body + "</g>";
        }
        int shadow = shape != null && shape.transform() != null ? (int) (tpl.shadow() * 0.75) : tpl.shadow();
        return compose(body, shadow, main, acc, metal, bg);
    }

    private Shape pickShape(String name, String category) {
        for (Shape shape : SHAPES) {
            if (shape.match().matcher(name).find() && templates.containsKey(shape.template())) return shape;
        }
        String fallback = CATEGORY_FALLBACK.get(category == null ? "" : category.toLowerCase(Locale.ROOT));
        if (fallback != null) {
            return SHAPES.stream().filter(sh -> sh.template().equals(fallback)).findFirst().orElse(null);
        }
        return null;
    }

    private String[] metalFor(String name) {
        String n = name.toLowerCase(Locale.ROOT);
        if (n.contains("rose")) return METALS.get("rose");
        if (n.contains("steel") || n.contains("silver")) return METALS.get("silver");
        if (n.contains("gold")) return METALS.get("gold");
        return METALS.get(List.of("gold", "silver", "rose").get(hash(name, "metal") % 3));
    }

    private void bookText(String name, String category, Map<String, String> v) {
        Matcher m = BOOK_NAME.matcher(name);
        String type;
        if (m.matches()) {
            v.put("t1", esc(m.group(1)));
            v.put("t2", esc(m.group(2)));
            type = m.group(3);
        } else {
            String[] words = name.split("\\s+");
            int half = Math.max(1, words.length / 2);
            v.put("t1", esc(clip(String.join(" ", Arrays.copyOfRange(words, 0, half)), 16)));
            v.put("t2", esc(clip(String.join(" ", Arrays.copyOfRange(words, half, words.length)), 16)));
            type = category == null ? "" : category;
        }
        v.put("t3", esc(type.toUpperCase(Locale.ROOT)));
        v.put("motif", motif(type.toLowerCase(Locale.ROOT)));
    }

    private static String motif(String type) {
        if (type.contains("cook")) {
            return "<path d=\"M245 240 H395 C395 292 362 322 320 322 C278 322 245 292 245 240Z\" fill=\"{{a1}}\"/>"
                    + "<rect x=\"232\" y=\"232\" width=\"176\" height=\"12\" rx=\"6\" fill=\"{{a2}}\"/>"
                    + "<path d=\"M290 215 c-12 -20 12 -30 0 -50 M320 215 c-12 -20 12 -30 0 -50 M350 215 c-12 -20 12 -30 0 -50\" stroke=\"{{w1}}\" stroke-width=\"6\" fill=\"none\" stroke-linecap=\"round\" opacity=\".8\"/>";
        }
        if (type.contains("bio")) {
            return "<circle cx=\"320\" cy=\"245\" r=\"82\" fill=\"{{a1}}\"/>"
                    + "<circle cx=\"320\" cy=\"228\" r=\"30\" fill=\"{{c2}}\"/>"
                    + "<path d=\"M262 312 C270 270 370 270 378 312 A82 82 0 0 1 262 312Z\" fill=\"{{c2}}\"/>";
        }
        if (type.contains("self")) {
            return "<path d=\"M190 330 L280 210 L320 260 L360 180 L450 330 Z\" fill=\"{{a1}}\"/>"
                    + "<path d=\"M360 180 V130\" stroke=\"{{w1}}\" stroke-width=\"5\"/><path d=\"M360 130 L398 142 L360 154Z\" fill=\"{{w1}}\"/>";
        }
        if (type.contains("program") || type.contains("code")) {
            return "<rect x=\"215\" y=\"175\" width=\"210\" height=\"150\" rx=\"14\" fill=\"{{k1}}\" opacity=\".85\"/>"
                    + "<text x=\"320\" y=\"272\" text-anchor=\"middle\" font-family=\"'Courier New', monospace\" font-size=\"64\" font-weight=\"700\" fill=\"{{a1}}\">&lt;/&gt;</text>";
        }
        return "<circle cx=\"345\" cy=\"225\" r=\"60\" fill=\"{{a1}}\"/>"
                + "<path d=\"M170 330 C220 290 270 320 320 300 S420 270 470 300 V330 Z\" fill=\"{{c2}}\" opacity=\".7\"/>"
                + "<path d=\"M170 330 C240 310 300 330 360 318 S440 310 470 320 V330 Z\" fill=\"{{w1}}\" opacity=\".25\"/>";
    }

    private static String compose(String body, int shadow, Palette main, Palette acc, String[] metal, String bg) {
        String screenTop = mix(main.c1(), "#0f1218", 0.72);
        String screenBottom = mix(acc.c1(), "#0f1218", 0.45);
        String bgCenter = mix(bg, "#ffffff", 0.55);
        return "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 800 1000\" width=\"800\" height=\"1000\">"
                + "<defs>"
                + "<radialGradient id=\"bg\" cx=\"50%\" cy=\"40%\" r=\"75%\"><stop offset=\"0\" stop-color=\"" + bgCenter + "\"/><stop offset=\"1\" stop-color=\"" + bg + "\"/></radialGradient>"
                + grad("gMain", main.c3(), main.c1(), main.c2())
                + grad("gAcc", acc.c3(), acc.c1(), acc.c2())
                + grad("gMetal", metal[2], metal[0], metal[1])
                + grad("gSteel", "#f4f6f8", "#cfd4da", "#98a0aa")
                + grad("gDark", "#4a4950", "#26252a", "#121114")
                + grad("gWhite", "#ffffff", "#f6f3ee", "#dcd5c9")
                + grad("gWood", "#dbb084", "#b88656", "#8c603a")
                + "<linearGradient id=\"gScreen\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"" + screenTop + "\"/><stop offset=\"1\" stop-color=\"" + screenBottom + "\"/></linearGradient>"
                + "<filter id=\"blur\" x=\"-50%\" y=\"-200%\" width=\"200%\" height=\"500%\"><feGaussianBlur stdDeviation=\"16\"/></filter>"
                + "<filter id=\"drop\" x=\"-30%\" y=\"-30%\" width=\"160%\" height=\"160%\"><feDropShadow dx=\"0\" dy=\"12\" stdDeviation=\"14\" flood-color=\"#3a2618\" flood-opacity=\".16\"/></filter>"
                + "</defs>"
                + "<rect width=\"800\" height=\"1000\" fill=\"url(#bg)\"/>"
                + "<ellipse cx=\"400\" cy=\"790\" rx=\"" + shadow + "\" ry=\"24\" fill=\"#3a2a1e\" opacity=\".18\" filter=\"url(#blur)\"/>"
                + "<g transform=\"translate(100 200)\" filter=\"url(#drop)\">" + body + "</g>"
                + "</svg>";
    }

    private static String grad(String id, String light, String mid, String dark) {
        return "<linearGradient id=\"" + id + "\" x1=\".1\" y1=\"0\" x2=\".9\" y2=\"1\"><stop offset=\"0\" stop-color=\"" + light
                + "\"/><stop offset=\".55\" stop-color=\"" + mid + "\"/><stop offset=\"1\" stop-color=\"" + dark + "\"/></linearGradient>";
    }

    private static String fill(String template, Map<String, String> values) {
        // Two passes: the book motif is inserted first and has tokens of its own.
        String once = replaceTokens(template, values);
        return replaceTokens(once, values);
    }

    private static String replaceTokens(String s, Map<String, String> values) {
        Matcher m = TOKEN.matcher(s);
        StringBuilder out = new StringBuilder();
        while (m.find()) {
            String val = values.get(m.group(1));
            m.appendReplacement(out, Matcher.quoteReplacement(val != null ? val : m.group(0)));
        }
        m.appendTail(out);
        return out.toString();
    }

    static String mix(String a, String b, double t) {
        int[] x = rgb(a), y = rgb(b);
        return String.format("#%02x%02x%02x",
                (int) Math.round(x[0] + (y[0] - x[0]) * t),
                (int) Math.round(x[1] + (y[1] - x[1]) * t),
                (int) Math.round(x[2] + (y[2] - x[2]) * t));
    }

    private static int[] rgb(String hex) {
        int v = Integer.parseInt(hex.substring(1), 16);
        return new int[]{(v >> 16) & 255, (v >> 8) & 255, v & 255};
    }

    private static int hash(String name, String salt) {
        CRC32 crc = new CRC32();
        crc.update((name.toLowerCase(Locale.ROOT) + "#" + salt).getBytes(StandardCharsets.UTF_8));
        return (int) (crc.getValue() & 0x7fffffff);
    }

    private static String firstWord(String s) {
        String t = s.trim();
        int i = t.indexOf(' ');
        return i > 0 ? t.substring(0, i) : t;
    }

    private static String clip(String s, int max) {
        return s.length() <= max ? s : s.substring(0, max - 1) + "…";
    }

    /** XML-escapes text placed inside the SVG (names come from admins and must not inject markup). */
    static String esc(String s) {
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;").replace("'", "&apos;");
    }
}
