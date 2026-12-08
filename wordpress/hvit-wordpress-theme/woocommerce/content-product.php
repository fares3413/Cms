<?php
defined('ABSPATH') || exit;
global $product;
if (!$product || !$product->is_visible()) { return; }
?>
<li <?php wc_product_class('hvit-product-card', $product); ?>>
    <a href="<?php the_permalink(); ?>" class="woocommerce-LoopProduct-link woocommerce-loop-product__link">
        <div class="hvit-product-card__media">
            <?php do_action('woocommerce_before_shop_loop_item_title'); ?>
        </div>
        <div class="hvit-product-card__meta">
            <h2 class="woocommerce-loop-product__title"><?php the_title(); ?></h2>
            <?php do_action('woocommerce_after_shop_loop_item_title'); ?>
        </div>
    </a>
    <?php woocommerce_template_loop_add_to_cart(); ?>
</li>
