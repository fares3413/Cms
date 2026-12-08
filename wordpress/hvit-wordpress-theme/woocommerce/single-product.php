<?php
if (!defined('ABSPATH')) { exit; }
get_header();
while (have_posts()) : the_post();
global $product;
$asset = get_template_directory_uri() . '/assets/hvit/';
?>
<main class="showcase" id="main">
  <section class="stage" id="stage" aria-label="<?php echo esc_attr($product->get_name()); ?>">
    <p class="crumbs mono"><a href="<?php echo esc_url(home_url('/')); ?>">Home</a> / <a href="<?php echo esc_url(wc_get_page_permalink('shop')); ?>">Shop</a> / <?php echo esc_html($product->get_name()); ?></p>
    <div class="chip-price"><b class="mono"><?php echo wp_kses_post($product->get_price_html()); ?></b><span>White · Black</span></div>
    <div class="world" id="world"><div class="layer"><p class="name display" aria-hidden="true"><span>Shag fur</span><span>jacket</span></p></div><div class="layer"><div class="floor"></div></div><div class="layer"><div class="model" id="model"><img src="<?php echo esc_url($asset . 'pose-new.webp'); ?>" alt="<?php echo esc_attr($product->get_name()); ?>"></div></div></div>
    <div class="stage-foot"><span class="mono">HV-01 / Faux fur</span><a class="go" href="#buy">Choose your size ↓</a></div>
  </section>

  <section class="buy" id="buy" aria-label="Buy <?php echo esc_attr($product->get_name()); ?>">
    <div class="spin" id="spin" aria-label="360 degree view, drag to turn"><canvas id="wpTurn" width="720" height="1260"></canvas><span class="deg mono" id="deg">000°</span><div class="dial"><i id="dialDot"></i></div><span class="how mono">↔ Drag · 360°</span></div>
    <div class="panel"><span class="eyebrow mono rv">HV-01 / Faux fur</span><h1 class="display rv"><?php echo esc_html($product->get_name()); ?></h1><div class="price-row rv"><span class="mono"><?php echo wp_kses_post($product->get_price_html()); ?></span><span class="tax">Duties and taxes included</span></div><div class="lede rte rv"><?php echo wp_kses_post(wpautop($product->get_description() ?: $product->get_short_description())); ?></div>
      <form class="cart" action="<?php echo esc_url($product->get_permalink()); ?>" method="post" enctype="multipart/form-data">
        <?php if ($product->is_type('variable')) { do_action('woocommerce_before_add_to_cart_button'); woocommerce_variable_add_to_cart(); } else { woocommerce_quantity_input(['min_value' => 1, 'input_value' => 1]); } ?>
        <?php if (!$product->is_type('variable')) : ?><button type="submit" name="add-to-cart" value="<?php echo esc_attr($product->get_id()); ?>" class="atb"><span>Add to bag</span></button><?php endif; ?>
      </form>
      <ul class="perks"><li>Ships in 48h</li><li>Free returns and exchanges for 30 days</li><li>No animal fibre, ever</li></ul>
    </div>
  </section>

  <section class="story" id="story" aria-label="The jacket in four scenes"><div class="pin"><?php foreach ([['story-1.webp','01 · The cut','Short and wide.'],['story-2.webp','02 · The street','Made for the cold.'],['story-3.webp','03 · The fit','Room for a hoodie.'],['story-4.webp','04 · The pair','White or black.']] as $scene) : ?><div class="scene"><img src="<?php echo esc_url($asset . $scene[0]); ?>" alt="<?php echo esc_attr($scene[2]); ?>"><div class="cap"><span class="eyebrow mono"><?php echo esc_html($scene[1]); ?></span><h2 class="display"><?php echo esc_html($scene[2]); ?></h2></div></div><?php endforeach; ?><span class="story-count mono">01 / 04</span></div></section>
  <section class="touch" id="touch"><img class="still" src="<?php echo esc_url($asset . 'fur-macro.webp'); ?>" alt="Close-up of faux fur"><div class="copy"><span class="eyebrow mono">Material / HV-01</span><h2 class="display">Run your hand<br>through it.</h2></div><div class="hint mono">↔ Drag to brush</div></section>
</main>
<?php endwhile; get_footer(); ?>
