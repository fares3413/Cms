<?php
defined('ABSPATH') || exit;

do_action('woocommerce_before_cart');
?>

<section class="hvit-cart" aria-labelledby="hvit-cart-title">
  <header class="hvit-cart__header">
    <p class="hvit-cart__eyebrow"><?php esc_html_e('Your selection', 'hvit-commerce'); ?></p>
    <h2 id="hvit-cart-title"><?php esc_html_e('Shopping bag', 'hvit-commerce'); ?></h2>
    <p class="hvit-cart__count"><?php echo esc_html(sprintf(_n('%d piece', '%d pieces', WC()->cart->get_cart_contents_count(), 'hvit-commerce'), WC()->cart->get_cart_contents_count())); ?></p>
  </header>

  <div class="hvit-cart__layout">
    <form class="woocommerce-cart-form hvit-cart__form" action="<?php echo esc_url(wc_get_cart_url()); ?>" method="post">
      <?php do_action('woocommerce_before_cart_table'); ?>
      <div class="hvit-cart__items" role="list">
        <?php do_action('woocommerce_before_cart_contents'); ?>
        <?php foreach (WC()->cart->get_cart() as $cart_item_key => $cart_item) :
          $_product = apply_filters('woocommerce_cart_item_product', $cart_item['data'], $cart_item, $cart_item_key);
          $product_id = apply_filters('woocommerce_cart_item_product_id', $cart_item['product_id'], $cart_item, $cart_item_key);
          if (!$_product || !$_product->exists() || $cart_item['quantity'] <= 0 || !apply_filters('woocommerce_cart_item_visible', true, $cart_item, $cart_item_key)) continue;
          $product_permalink = apply_filters('woocommerce_cart_item_permalink', $_product->is_visible() ? $_product->get_permalink($cart_item) : '', $cart_item, $cart_item_key);
        ?>
          <article class="hvit-cart-item <?php echo esc_attr(apply_filters('woocommerce_cart_item_class', 'cart_item', $cart_item, $cart_item_key)); ?>" role="listitem">
            <div class="hvit-cart-item__media">
              <?php
              $thumbnail = apply_filters('woocommerce_cart_item_thumbnail', $_product->get_image('woocommerce_thumbnail'), $cart_item, $cart_item_key);
              echo $product_permalink ? '<a href="' . esc_url($product_permalink) . '">' . $thumbnail . '</a>' : $thumbnail; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
              ?>
            </div>
            <div class="hvit-cart-item__body">
              <div class="hvit-cart-item__top">
                <div>
                  <p class="hvit-cart-item__type">HVIT / Arctic Study</p>
                  <h3><?php echo $product_permalink ? '<a href="' . esc_url($product_permalink) . '">' . wp_kses_post($_product->get_name()) . '</a>' : wp_kses_post($_product->get_name()); ?></h3>
                  <div class="hvit-cart-item__variation"><?php echo wc_get_formatted_cart_item_data($cart_item); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></div>
                </div>
                <div class="hvit-cart-item__price"><?php echo apply_filters('woocommerce_cart_item_subtotal', WC()->cart->get_product_subtotal($_product, $cart_item['quantity']), $cart_item, $cart_item_key); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></div>
              </div>
              <div class="hvit-cart-item__actions">
                <label>
                  <span><?php esc_html_e('Quantity', 'hvit-commerce'); ?></span>
                  <?php
                  if ($_product->is_sold_individually()) {
                    printf('<input type="hidden" name="cart[%s][qty]" value="1">1', esc_attr($cart_item_key));
                  } else {
                    woocommerce_quantity_input([
                      'input_name' => "cart[{$cart_item_key}][qty]",
                      'input_value' => $cart_item['quantity'],
                      'max_value' => $_product->get_max_purchase_quantity(),
                      'min_value' => 0,
                      'product_name' => $_product->get_name(),
                    ], $_product, true);
                  }
                  ?>
                </label>
                <?php
                echo apply_filters('woocommerce_cart_item_remove_link', sprintf(
                  '<a href="%s" class="hvit-cart-item__remove remove" aria-label="%s" data-product_id="%s" data-product_sku="%s">%s</a>',
                  esc_url(wc_get_cart_remove_url($cart_item_key)),
                  esc_attr(sprintf(__('Remove %s from cart', 'woocommerce'), wp_strip_all_tags($_product->get_name()))),
                  esc_attr($product_id),
                  esc_attr($_product->get_sku()),
                  esc_html__('Remove', 'hvit-commerce')
                ), $cart_item_key);
                ?>
              </div>
            </div>
          </article>
        <?php endforeach; ?>
        <?php do_action('woocommerce_cart_contents'); ?>
      </div>

      <div class="hvit-cart__utilities">
        <?php if (wc_coupons_enabled()) : ?>
          <div class="hvit-cart__coupon coupon">
            <label for="coupon_code"><?php esc_html_e('Promotional code', 'hvit-commerce'); ?></label>
            <div><input type="text" name="coupon_code" id="coupon_code" value="" placeholder="HVIT10"><button type="submit" name="apply_coupon" value="<?php esc_attr_e('Apply coupon', 'woocommerce'); ?>"><?php esc_html_e('Apply', 'hvit-commerce'); ?></button></div>
          </div>
        <?php endif; ?>
        <button type="submit" class="hvit-cart__update" name="update_cart" value="<?php esc_attr_e('Update cart', 'woocommerce'); ?>"><?php esc_html_e('Update bag', 'hvit-commerce'); ?></button>
        <?php do_action('woocommerce_cart_actions'); ?>
        <?php wp_nonce_field('woocommerce-cart', 'woocommerce-cart-nonce'); ?>
      </div>
      <?php do_action('woocommerce_after_cart_contents'); ?>
      <?php do_action('woocommerce_after_cart_table'); ?>
    </form>

    <aside class="hvit-cart__summary" aria-label="<?php esc_attr_e('Order summary', 'hvit-commerce'); ?>">
      <p class="hvit-cart__eyebrow"><?php esc_html_e('Order summary', 'hvit-commerce'); ?></p>
      <?php do_action('woocommerce_before_cart_collaterals'); ?>
      <div class="cart-collaterals"><?php do_action('woocommerce_cart_collaterals'); ?></div>
      <div class="hvit-cart__assurance"><span><?php esc_html_e('Ships in 48h', 'hvit-commerce'); ?></span><span><?php esc_html_e('Free returns, 30 days', 'hvit-commerce'); ?></span></div>
    </aside>
  </div>
</section>

<?php do_action('woocommerce_after_cart'); ?>
