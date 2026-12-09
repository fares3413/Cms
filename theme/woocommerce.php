<?php
if ((function_exists('is_product') && is_product()) || isset($_GET['product'])) {
    include get_template_directory() . '/woocommerce/single-product.php';
    return;
}
get_header();
woocommerce_content();
get_footer();
