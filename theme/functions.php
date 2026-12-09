<?php
if (!defined('ABSPATH')) {
    exit;
}

define('HVIT_VERSION', '2.1.0');

function hvit_setup(): void {
    load_theme_textdomain('hvit-commerce', get_template_directory() . '/languages');
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
    add_theme_support('html5', ['search-form', 'gallery', 'caption', 'style', 'script']);
    add_theme_support('custom-logo', ['height' => 80, 'width' => 320, 'flex-height' => true, 'flex-width' => true]);
    add_theme_support('woocommerce');
    add_theme_support('wc-product-gallery-zoom');
    add_theme_support('wc-product-gallery-lightbox');
    add_theme_support('wc-product-gallery-slider');
    register_nav_menus([
        'primary' => __('Primary navigation', 'hvit-commerce'),
        'footer' => __('Footer navigation', 'hvit-commerce'),
    ]);
}
add_action('after_setup_theme', 'hvit_setup');

function hvit_assets(): void {
    wp_enqueue_style('hvit-style', get_template_directory_uri() . '/assets/css/hvit.css', [], HVIT_VERSION);
    if (is_front_page()) {
        wp_enqueue_style('hvit-home', get_template_directory_uri() . '/assets/css/hvit-home.css', ['hvit-style'], HVIT_VERSION);
    } elseif (function_exists('is_product') && is_product()) {
        wp_enqueue_style('hvit-product', get_template_directory_uri() . '/assets/css/hvit-product.css', ['hvit-style'], HVIT_VERSION);
    }
    wp_enqueue_script('hvit-theme', get_template_directory_uri() . '/assets/js/hvit.js', [], HVIT_VERSION, true);
    if (is_front_page()) {
        wp_enqueue_script('hvit-home', get_template_directory_uri() . '/assets/js/hvit-home-source.js', ['hvit-theme'], HVIT_VERSION, true);
    } elseif (function_exists('is_product') && is_product()) {
        wp_enqueue_script('hvit-product', get_template_directory_uri() . '/assets/js/hvit-product-wp.js', ['hvit-theme'], HVIT_VERSION, true);
    }
    wp_localize_script('hvit-theme', 'hvitTheme', [
        'ajaxUrl' => admin_url('admin-ajax.php'),
        'cartUrl' => function_exists('wc_get_cart_url') ? wc_get_cart_url() : home_url('/cart/'),
        'nonce' => wp_create_nonce('hvit_cart'),
        'assetBase' => get_template_directory_uri() . '/assets/hvit/',
        'currency' => function_exists('get_woocommerce_currency_symbol') ? get_woocommerce_currency_symbol() : '$',
    ]);
    if (is_front_page()) {
        wp_add_inline_script('hvit-theme', 'window.HVIT_ASSET_BASE=' . wp_json_encode(get_template_directory_uri() . '/assets/hvit/') . ';window.HVIT_HOME=' . wp_json_encode(hvit_home_data()) . ';', 'after');
    }
}
add_action('wp_enqueue_scripts', 'hvit_assets');

function hvit_body_classes(array $classes): array {
    $classes[] = 'hvit-site';
    return $classes;
}
add_filter('body_class', 'hvit_body_classes');

function hvit_menu_fallback(): void {
    echo '<ul class="hvit-nav__list">';
    echo '<li><a href="' . esc_url(home_url('/shop/')) . '">' . esc_html__('Shop', 'hvit-commerce') . '</a></li>';
    echo '<li><a href="' . esc_url(home_url('/about/')) . '">' . esc_html__('About', 'hvit-commerce') . '</a></li>';
    echo '</ul>';
}

function hvit_cart_count_fragment(array $fragments): array {
    ob_start();
    ?>
    <span class="hvit-cart-count" aria-live="polite"><?php echo esc_html(WC()->cart ? WC()->cart->get_cart_contents_count() : 0); ?></span>
    <?php
    $fragments['.hvit-cart-count'] = ob_get_clean();
    return $fragments;
}
add_filter('woocommerce_add_to_cart_fragments', 'hvit_cart_count_fragment');

function hvit_product_badge(): void {
    global $product;
    if (!$product instanceof WC_Product) {
        return;
    }
    if (!$product->is_in_stock()) {
        echo '<span class="hvit-product-badge">' . esc_html__('Sold out', 'hvit-commerce') . '</span>';
    } elseif ($product->is_on_sale()) {
        echo '<span class="hvit-product-badge">' . esc_html__('Sale', 'hvit-commerce') . '</span>';
    }
}
add_action('woocommerce_before_shop_loop_item_title', 'hvit_product_badge', 8);

function hvit_customize_register(WP_Customize_Manager $customizer): void {
    $customizer->add_section('hvit_home', [
        'title' => __('HVIT homepage', 'hvit-commerce'),
        'priority' => 30,
    ]);
    $settings = [
        'hvit_hero_heading' => ['The jacket collection', 'Hero heading'],
        'hvit_hero_copy' => ['Objects for cold streets. Cut with intention and built to outlast the season.', 'Hero description'],
        'hvit_manifesto' => ['Cut once. Worn for years.', 'Manifesto heading'],
        'hvit_manifesto_copy' => ['A study in volume, texture and utility. Garments designed to move through the city and remain in rotation.', 'Manifesto description'],
    ];
    foreach ($settings as $id => [$default, $label]) {
        $customizer->add_setting($id, ['default' => $default, 'sanitize_callback' => 'sanitize_text_field']);
        $customizer->add_control($id, ['section' => 'hvit_home', 'label' => __($label, 'hvit-commerce'), 'type' => 'text']);
    }
}
add_action('customize_register', 'hvit_customize_register');

function hvit_woocommerce_layout(): void {
    remove_action('woocommerce_before_main_content', 'woocommerce_output_content_wrapper', 10);
    remove_action('woocommerce_after_main_content', 'woocommerce_output_content_wrapper_end', 10);
    remove_action('woocommerce_sidebar', 'woocommerce_get_sidebar', 10);
    add_action('woocommerce_before_main_content', function (): void {
        echo '<main id="main" class="hvit-commerce-main">';
    }, 10);
    add_action('woocommerce_after_main_content', function (): void {
        echo '</main>';
    }, 10);
}
add_action('after_setup_theme', 'hvit_woocommerce_layout', 20);

function hvit_loop_columns(): int {
    return 3;
}
add_filter('loop_shop_columns', 'hvit_loop_columns');

function hvit_products_per_page(): int {
    return 12;
}
add_filter('loop_shop_per_page', 'hvit_products_per_page');

/** Convert a WooCommerce product to the compact shape expected by the original HVIT motion code. */
function hvit_product_data(WC_Product $product): array {
    $variants = [];
    if ($product->is_type('variable')) {
        foreach ($product->get_available_variations() as $variation) {
            $options = [];
            foreach ($variation['attributes'] as $value) {
                $options[] = (string) $value;
            }
            $variants[] = [
                'id' => (int) $variation['variation_id'],
                'title' => implode(' / ', array_filter($options)) ?: 'Default Title',
                'available' => !empty($variation['is_in_stock']) && !empty($variation['is_purchasable']),
                'price' => (int) round(((float) $variation['display_price']) * 100),
                'options' => $options,
                'featured_image' => ['src' => $variation['image']['src'] ?? ''],
            ];
        }
    } else {
        $variants[] = [
            'id' => $product->get_id(),
            'title' => 'Default Title',
            'available' => $product->is_in_stock() && $product->is_purchasable(),
            'price' => (int) round(((float) $product->get_price()) * 100),
            'options' => ['Default'],
        ];
    }

    return [
        'id' => $product->get_id(),
        'title' => $product->get_name(),
        'price' => (int) round(((float) $product->get_price()) * 100),
        'available' => $product->is_in_stock(),
        'url' => $product->get_permalink(),
        'description' => wp_strip_all_tags($product->get_short_description() ?: $product->get_description()),
        'featured_image' => wp_get_attachment_image_url($product->get_image_id(), 'large') ?: '',
        'options' => $product->is_type('variable') ? array_values(array_map('wc_attribute_label', array_keys($product->get_variation_attributes()))) : ['Title'],
        'variants' => $variants,
    ];
}

function hvit_home_products(): array {
    if (!function_exists('wc_get_products')) {
        return [];
    }
    return wc_get_products(['status' => 'publish', 'limit' => 5, 'orderby' => 'date', 'order' => 'DESC']);
}

function hvit_home_data(): array {
    $products = hvit_home_products();
    $data = array_map('hvit_product_data', $products);
    return ['pack' => array_slice($data, 0, 3), 'featured' => $data[0] ?? null];
}

function hvit_ajax_add_to_cart(): void {
    check_ajax_referer('hvit_cart', 'nonce');
    if (!function_exists('WC')) {
        wp_send_json_error(['message' => __('WooCommerce is unavailable.', 'hvit-commerce')], 503);
    }
    if (null === WC()->cart) {
        wc_load_cart();
    }
    $raw = isset($_POST['items']) ? wp_unslash($_POST['items']) : '[]';
    $items = json_decode($raw, true);
    if (!is_array($items) || !$items) {
        wp_send_json_error(['message' => __('No item selected.', 'hvit-commerce')], 400);
    }
    foreach ($items as $item) {
        $requested_id = absint($item['id'] ?? 0);
        $quantity = max(1, absint($item['quantity'] ?? 1));
        $object = wc_get_product($requested_id);
        if (!$object || !$object->is_purchasable() || !$object->is_in_stock()) {
            continue;
        }
        $variation_id = $object->is_type('variation') ? $requested_id : 0;
        $product_id = $variation_id ? $object->get_parent_id() : $requested_id;
        $attributes = $variation_id ? $object->get_variation_attributes() : [];
        WC()->cart->add_to_cart($product_id, $quantity, $variation_id, $attributes);
    }
    WC()->cart->calculate_totals();
    wp_send_json_success([
        'count' => WC()->cart->get_cart_contents_count(),
        'url' => wc_get_cart_url(),
    ]);
}
add_action('wp_ajax_hvit_add_to_cart', 'hvit_ajax_add_to_cart');
add_action('wp_ajax_nopriv_hvit_add_to_cart', 'hvit_ajax_add_to_cart');

function hvit_product_template(string $template): string {
    if (is_singular('product') || (function_exists('is_product') && is_product()) || isset($_GET['product'])) {
        return get_template_directory() . '/woocommerce/single-product.php';
    }
    return $template;
}
add_filter('template_include', 'hvit_product_template', 99);

function hvit_mailpit(PHPMailer\PHPMailer\PHPMailer $mailer): void {
    if (defined('WP_ENVIRONMENT_TYPE') && WP_ENVIRONMENT_TYPE === 'production') return;
    $mailer->isSMTP();
    $mailer->Host = 'mailpit';
    $mailer->Port = 1025;
    $mailer->SMTPAuth = false;
    $mailer->SMTPSecure = false;
}
add_action('phpmailer_init', 'hvit_mailpit');

function hvit_checkout_consent(): void {
    woocommerce_form_field('hvit_privacy_consent', [
        'type' => 'checkbox',
        'class' => ['form-row privacy-consent'],
        'label' => __('J’accepte la politique de confidentialité et l’utilisation de données fictives pour cette commande.', 'hvit-commerce'),
        'required' => true,
    ], WC()->checkout()->get_value('hvit_privacy_consent'));
}
add_action('woocommerce_review_order_before_submit', 'hvit_checkout_consent', 8);

function hvit_validate_checkout_consent(): void {
    if (empty($_POST['hvit_privacy_consent'])) {
        wc_add_notice(__('Veuillez accepter la politique de confidentialité.', 'hvit-commerce'), 'error');
    }
}
add_action('woocommerce_checkout_process', 'hvit_validate_checkout_consent');
