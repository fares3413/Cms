<?php
if (!defined('ABSPATH')) { exit; }
get_header();
$products = hvit_home_products();
$pack = array_slice($products, 0, 3);
$featured = $products[0] ?? null;
$asset = static fn(string $name): string => get_template_directory_uri() . '/assets/hvit/' . $name;
$pack_total = array_sum(array_map(static fn($p): float => (float) $p->get_price(), $pack));
?>
<div class="loader" id="loader" aria-hidden="true">
  <span class="brand">HVIT</span>
  <?php foreach ([[0,0,66,36,-5,-9],[66,0,34,62,7,-4],[0,36,30,64,-9,12],[30,36,36,64,-3,22],[66,62,34,38,9,14]] as $i => $f) : ?>
    <div class="frag" style="--l:<?php echo $f[0]; ?>;--t:<?php echo $f[1]; ?>;--w:<?php echo $f[2]; ?>;--h:<?php echo $f[3]; ?>;--x:<?php echo $f[4]; ?>;--y:<?php echo $f[5]; ?>;--i:<?php echo $i; ?>"><img src="<?php echo esc_url($asset('editorial.webp')); ?>" alt=""></div>
  <?php endforeach; ?>
  <span class="count mono" id="loadCount">000</span>
</div>

<main id="main">
  <section class="track" id="track" aria-label="Pack 01 lookbook">
    <div class="stage">
      <h1 class="ghost rise d1" id="ghost">Scroll to reveal</h1>
      <div class="fig rise d2" id="fig">
        <img class="pose on" src="<?php echo esc_url($asset('pose0.webp')); ?>" width="1100" height="1800" alt="Model wearing the HVIT Arctic Study look">
        <canvas class="vid" id="heroVid" aria-hidden="true"></canvas>
        <canvas class="vid" id="turnVid" aria-hidden="true"></canvas>
      </div>
      <div class="spin mono" id="spin" aria-hidden="true"><svg viewBox="0 0 24 12" width="22" height="11"><path d="M1 6h22M5 2 1 6l4 4M19 2l4 4-4 4" fill="none" stroke="currentColor"/></svg>Drag to turn 360°</div>
      <div class="arrows l rise d3" id="arrL"><svg viewBox="0 0 12 80"><path d="M6 0v78M1 72l5 6 5-6" fill="none" stroke="currentColor"/></svg></div>
      <div class="arrows r rise d3" id="arrR"><svg viewBox="0 0 12 80"><path d="M6 0v78M1 72l5 6 5-6" fill="none" stroke="currentColor"/></svg></div>
      <div class="chap" id="chap"><span class="rule"></span><span class="txt"><span class="mono" id="chapN">01 / 03</span><b id="chapT"><?php echo esc_html($pack[0]->get_name() ?? 'Arctic Jacket'); ?></b><span class="p mono" id="chapP"></span></span></div>
      <div class="tl mono" id="tl"><div class="bar"><div class="fill" id="tlFill"></div><div class="knob" id="tlKnob"></div></div><div class="ticks"><span>00:00</span><span class="now" id="tlNow">00:00</span><span>00:11</span></div></div>

      <aside class="panel" id="panel" aria-label="Pack purchase options">
        <button class="grab" id="grab" type="button" aria-expanded="false"><span></span></button>
        <div class="ph mono" id="ph"><span>The pack · <?php echo count($pack); ?> pieces</span><span class="more">Details</span></div>
        <h2>Arctic<br>Study</h2>
        <p class="lede">Shag fur on top, quilted nylon below, more shag at the ankle. Built as one look, sold as one or three.</p>
        <ul class="items" id="items">
          <?php foreach ($pack as $index => $product) : ?>
          <li class="item" data-tag="PIECE <?php echo $index + 1; ?>"><label>
            <input type="checkbox" <?php checked($product->is_in_stock()); ?> <?php disabled(!$product->is_in_stock()); ?>>
            <span class="thumb"><img src="<?php echo esc_url($asset(['jacket.webp','cargo.webp','boots.webp'][$index] ?? 'jacket.webp')); ?>" alt=""></span>
            <span class="meta"><b><?php echo esc_html($product->get_name()); ?></b><span class="mono">HVIT / 0<?php echo $index + 1; ?></span></span>
            <span class="price mono"><?php echo wp_kses_post(wc_price($product->get_price())); ?></span>
          </label></li>
          <?php endforeach; ?>
        </ul>
        <div class="sizes"><fieldset><legend>Size</legend><div class="chips" id="chips"><?php foreach (['XS','S','M','L','XL'] as $size) : ?><button type="button" class="chip" aria-pressed="<?php echo $size === 'M' ? 'true' : 'false'; ?>"><?php echo $size; ?></button><?php endforeach; ?></div></fieldset></div>
        <div class="total"><span>Total</span><strong class="mono" id="total"><?php echo wp_kses_post(wc_price($pack_total)); ?></strong></div>
        <button class="atb" id="atb" type="button"><span id="atbLbl">Add to bag</span></button>
        <div class="fine mono"><span>Ships in 48h</span><span>Free returns, 30 days</span></div>
      </aside>
    </div>
  </section>

  <section class="shop" id="shop" aria-label="New in">
    <div class="sec-head"><div class="rv"><span class="eyebrow mono">Fall / Winter 26</span><h2><span class="rv-line"><span>New in</span></span></h2></div><a class="link-arrow rv" href="<?php echo esc_url(wc_get_page_permalink('shop')); ?>">View all →</a></div>
    <div class="grid" id="grid">
      <?php $fallbacks = ['jacket.webp','cargo.webp','boots.webp','look-new.webp','outfit-swap2.webp']; foreach ($products as $index => $product) :
        $primary_id = $product->get_image_id();
        $gallery_ids = $product->get_gallery_image_ids();
        $primary_url = $primary_id ? wp_get_attachment_image_url($primary_id, 'large') : $asset($fallbacks[$index] ?? 'jacket.webp');
        $secondary_url = !empty($gallery_ids) ? wp_get_attachment_image_url($gallery_ids[0], 'large') : $primary_url;
      ?>
      <article class="card rv" style="--i:<?php echo $index % 3; ?>">
        <a class="media" href="<?php echo esc_url($product->get_permalink()); ?>"><span class="badge"><?php echo $product->is_on_sale() ? 'Sale' : ($product->is_in_stock() ? 'New' : 'Sold out'); ?></span><img class="a" src="<?php echo esc_url($primary_url); ?>" alt="<?php echo esc_attr($product->get_name()); ?>" loading="lazy"><img class="b" src="<?php echo esc_url($secondary_url); ?>" alt="" loading="lazy"></a>
        <?php if ($product->is_in_stock()) : ?><button class="quick" type="button" data-variant="<?php echo esc_attr($product->get_id()); ?>">Quick add +</button><?php endif; ?>
        <div class="info"><div><b><?php echo esc_html($product->get_name()); ?></b><span>HVIT / Arctic Study</span></div><span class="pr mono"><?php echo wp_kses_post($product->get_price_html()); ?></span></div>
      </article>
      <?php endforeach; ?>
    </div>
  </section>

  <section class="coll" id="coll" aria-label="The Fur Collection">
    <h2><span class="rv-line"><span>The fur</span></span><span class="rv-line" style="--i:1"><span>collection</span></span></h2>
    <p class="sub rv">Three looks cut from the same cloth. Shag on top, quilted nylon below.</p>
    <div class="looks" id="looks"><button class="side prev" id="sidePrev" type="button"><img alt=""></button><div class="center" id="center"><img class="base" src="<?php echo esc_url($asset('coll-base.webp')); ?>" alt=""><img class="outfit on" src="<?php echo esc_url($asset('coll-1.webp')); ?>" alt="White shag look"><img class="outfit" src="<?php echo esc_url($asset('coll-2.webp')); ?>" alt="Black shag look"><img class="outfit" src="<?php echo esc_url($asset('coll-3.webp')); ?>" alt="Grey shag look"></div><img class="flyer" id="flyIn" alt=""><img class="flyer" id="flyOut" alt=""><button class="side next" id="sideNext" type="button"><img alt=""></button></div>
    <div class="pager mono"><button type="button" id="prevLook">‹</button><span><span id="lookN">01</span> / 03</span><button type="button" id="nextLook">›</button></div>
    <div class="meta2"><b id="lookT">Arctic Study</b><span class="mono" id="lookP">3 pieces</span><br><a href="#track">Shop the look</a></div>
  </section>

  <section class="edz" id="edz" aria-label="Brand story"><div class="pin"><img id="edzImg" src="<?php echo esc_url($asset('editorial.webp')); ?>" alt="HVIT campaign"><img class="tee" id="edzTee" src="<?php echo esc_url($asset('jacket-tee.webp')); ?>" alt=""><div class="half l" id="halfL"><img src="<?php echo esc_url($asset('jacket-closeup-cut.webp')); ?>" alt=""></div><div class="half r" id="halfR"><img src="<?php echo esc_url($asset('jacket-closeup-cut.webp')); ?>" alt=""></div><div class="cap" id="edzCap"><b>Made for the cold.<br>Worn in the city.</b>Oslo, November 2026</div></div></section>

  <section class="ugc" id="archive" aria-label="Community"><div class="head"><div class="rv"><h2>@hvit.archive</h2><p>Worn by you. Tag us to get in the archive.</p></div><a class="pill rv" href="#">Follow the archive ↗</a></div><div class="rail" tabindex="0">
    <?php foreach ([['ugc1.webp','@jonas.k · Shag Jacket'],['ugc2.webp','@mira.lund · Yeti Shag Boot'],['ugc3.webp','@noor.st · Shag Jacket'],['ugc4.webp','@twofold · Pack 01'],['editorial.webp','@hvit · Arctic Study']] as $i => $ugc) : ?><figure class="rv" style="--i:<?php echo $i; ?>"><div class="ph2"><img src="<?php echo esc_url($asset($ugc[0])); ?>" alt="HVIT community look" loading="lazy"></div><figcaption><?php echo esc_html($ugc[1]); ?></figcaption></figure><?php endforeach; ?>
  </div></section>

  <?php if ($featured) : ?>
  <section class="pdp" id="pdp" aria-label="Featured piece"><div class="copy rv"><span class="eyebrow mono">Featured / HVIT</span><h2><span class="rv-line"><span>Built for cold.</span></span><span class="rv-line"><span>Kept for years.</span></span></h2><p><?php echo esc_html(wp_trim_words(wp_strip_all_tags($featured->get_description()), 45)); ?></p></div><div class="shot rv"><img id="pdpImg" src="<?php echo esc_url($asset('jacket.webp')); ?>" alt="<?php echo esc_attr($featured->get_name()); ?>"></div><div class="buy rv"><h3><?php echo esc_html($featured->get_name()); ?></h3><p class="pr mono" id="pdpPrice"><?php echo wp_kses_post($featured->get_price_html()); ?></p><div id="pdpColourOpt"><span class="lbl2">Colour · <span id="swName">White</span></span><div class="sw" id="sw"></div></div><div id="pdpSizeOpt"><span class="lbl2">Size</span><div class="chips" id="pdpChips"></div></div><span class="lbl2">Quantity</span><div class="qty"><button id="qMinus">−</button><output id="qVal">1</output><button id="qPlus">+</button></div><button class="atb" id="pdpAtb"><span id="pdpLbl">Add to bag</span></button><p class="pdp-msg" id="pdpMsg"></p><div class="fine mono"><span>Ships in 48h</span><span>Free returns, 30 days</span></div><a class="link-arrow" href="<?php echo esc_url($featured->get_permalink()); ?>">View full details →</a></div></section>
  <?php endif; ?>

  <section class="drop" id="drop"><div><p class="big"><span class="rv-line"><span>Pack_02</span></span><span class="rv-line"><span><em>Drops 12.12</em></span></span></p><p class="lede rv">Four pieces, one run, no restock. Sign up and get the link an hour before everyone else.</p></div><div class="rv"><div class="clock" id="clock"><div><b id="cD">00</b><span>Days</span></div><div><b id="cH">00</b><span>Hours</span></div><div><b id="cM">00</b><span>Min</span></div><div><b id="cS">00</b><span>Sec</span></div></div><form id="notify" class="notify"><input id="email" type="email" placeholder="Email address" required><button type="submit">Notify me</button></form><p class="fineprint" id="notifyMsg">One email on drop day. Unsubscribe any time.</p></div></section>
</main>
<?php get_footer(); ?>
