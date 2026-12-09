<?php
/**
 * Remplace le catalogue WooCommerce par les produits HVIT.
 *
 * - Met à la corbeille les produits dont le SKU ne commence pas par « HV- ».
 * - Supprime les catégories devenues vides (sauf la catégorie par défaut).
 * - Crée (ou met à jour, par SKU) 12 produits HVIT : 11 simples + 1 variable.
 *
 * Idempotent. Ne touche ni aux taxes, ni à la livraison, ni aux pages.
 * À exécuter dans WordPress (wp eval-file, ou inclus après wp-load.php).
 */

if (!defined('ABSPATH')) { exit(1); }
require_once ABSPATH . 'wp-admin/includes/image.php';

$log = [];
$theme_dir = get_theme_root() . '/hvit-commerce/assets';

function hvit_img(string $rel, string $theme_dir): int {
    $found = get_posts(['post_type' => 'attachment', 'post_status' => 'inherit', 'posts_per_page' => 1,
        'fields' => 'ids', 'meta_key' => '_hvit_catalog_source', 'meta_value' => $rel]);
    if ($found) return (int) $found[0];
    $src = $theme_dir . '/' . $rel;
    if (!is_readable($src)) return 0;
    $up = wp_upload_bits(basename($rel), null, file_get_contents($src));
    if (!empty($up['error'])) return 0;
    $id = wp_insert_attachment(['post_mime_type' => wp_check_filetype($up['file'])['type'],
        'post_title' => ucwords(str_replace(['-', '_'], ' ', pathinfo($rel, PATHINFO_FILENAME))),
        'post_status' => 'inherit'], $up['file']);
    wp_update_attachment_metadata($id, wp_generate_attachment_metadata($id, $up['file']));
    update_post_meta($id, '_hvit_catalog_source', $rel);
    return (int) $id;
}

function hvit_cat(string $name, string $slug): int {
    $t = get_term_by('slug', $slug, 'product_cat');
    if ($t) return (int) $t->term_id;
    $c = wp_insert_term($name, 'product_cat', ['slug' => $slug]);
    return is_wp_error($c) ? 0 : (int) $c['term_id'];
}

// 1. Anciens produits -> corbeille
$old = wc_get_products(['limit' => -1, 'status' => ['publish', 'draft', 'private', 'pending'], 'type' => ['simple', 'variable', 'grouped', 'external']]);
$old_cats = [];
foreach ($old as $p) {
    if (str_starts_with((string) $p->get_sku(), 'HV-')) continue;
    $old_cats = array_merge($old_cats, $p->get_category_ids());
    wp_trash_post($p->get_id());
    $log[] = 'corbeille: ' . $p->get_name() . ' (#' . $p->get_id() . ')';
}

// 2. Catégories HVIT
$cats = ['jackets' => hvit_cat('Jackets', 'jackets'), 'bottoms' => hvit_cat('Bottoms', 'bottoms'), 'footwear' => hvit_cat('Footwear', 'footwear')];

// 3. Produits simples
$G = 'products-generated/';
$items = [
  ['Shaggy Fur Jacket','HV-JKT-001',320,null,10,'jackets',$G.'shaggy-fur-jacket.png','White faux fur. Oversized fit. Fully lined.','Oversized white shaggy faux fur jacket with a sculptural silhouette and soft tonal texture.',['hvit/story-1.webp','hvit/story-3.webp','hvit/editorial.webp'],true],
  ['Quilted Cargo Trousers','HV-BTM-001',210,168,15,'bottoms',$G.'quilted-cargo-trousers.png','Quilted shell. Relaxed fit. Cargo pockets.','Black quilted cargo trousers engineered with a relaxed volume and functional thigh pockets.',['hvit/look2.webp','hvit/look3.webp','hvit/ugc2.webp'],true],
  ['Shaggy Fur Boots','HV-FTW-001',240,null,8,'footwear',$G.'shaggy-fur-boots.png','Tall silhouette. Soft faux fur. Structured sole.','Tall white shaggy fur boots designed as a bold winter statement with a stable sole.',['hvit/story-2.webp','hvit/outfit-swap2.webp','hvit/ugc4.webp'],true],
  ['Black Shag Jacket','HV-JKT-002',310,null,9,'jackets',$G.'black-shag-jacket.png','Black long-pile jacket cut for an oversized city silhouette.','A dense faux-fur outer layer with dropped shoulders, a clean front and a soft cotton lining. Designed in Oslo and made for cold urban days.',[],true],
  ['Grey Shag Gilet','HV-GIL-001',260,null,7,'jackets',$G.'grey-shag-gilet.png','Layered grey faux-fur gilet with an architectural cut.','A sleeveless winter layer with a high-volume pile and a straight body. Wear it over knitwear or under a technical shell.',[],true],
  ['Arctic Layered Jacket','HV-JKT-003',345,null,5,'jackets',$G.'arctic-layered-jacket.png','Statement outerwear combining shag texture and technical proportions.','The Arctic Layered Jacket balances warmth, movement and a deliberately exaggerated silhouette. Finished with reinforced seams and a two-way zip.',[],false],
  ['Technical Shell Jacket','HV-JKT-004',295,null,11,'jackets',$G.'technical-shell-jacket.png','Light technical shell designed for layered winter looks.','A lightweight city shell with a clean neckline, practical zip closure and enough volume for a hoodie or faux-fur layer.',[],false],
  ['Thermal Cargo Trousers','HV-BTM-002',195,null,12,'bottoms',$G.'thermal-cargo-trousers.png','Insulated cargo trousers with articulated knees.','Warm quilted trousers with oversized side pockets, adjustable hems and a relaxed unisex fit. Built for daily winter wear.',[],false],
  ['Studio Wide Trousers','HV-BTM-003',180,null,0,'bottoms',$G.'studio-wide-trousers.png','Wide-leg trousers with a soft structured fall.','A generous studio trouser with a clean waist and fluid leg.',[],false],
  ['Yeti Ankle Boots','HV-FTW-002',220,null,8,'footwear',$G.'yeti-ankle-boots.png','Compact shag boot with a stable winter sole.','An ankle-height version of the HVIT shag boot, lined for warmth and mounted on a lightweight gripped sole.',[],true],
  ['Arctic Platform Boots','HV-FTW-003',255,null,6,'footwear',$G.'arctic-platform-boots.png','High-volume winter boot with a raised sole.','A sculptural platform boot wrapped in soft faux fur. The gripped sole and padded lining make it practical beyond the studio.',[],false],
];
foreach ($items as [$name, $sku, $price, $sale, $stock, $cat, $img, $short, $long, $gallery, $featured]) {
    $ids = wc_get_products(['sku' => $sku, 'limit' => 1, 'return' => 'ids', 'status' => 'any']);
    $p = $ids ? new WC_Product_Simple($ids[0]) : new WC_Product_Simple();
    $p->set_name($name); $p->set_slug(sanitize_title($name)); $p->set_sku($sku); $p->set_status('publish');
    $p->set_catalog_visibility('visible'); $p->set_featured($featured);
    $p->set_regular_price((string) $price); $p->set_sale_price($sale ? (string) $sale : '');
    $p->set_manage_stock(true); $p->set_stock_quantity($stock); $p->set_stock_status($stock > 0 ? 'instock' : 'outofstock');
    $p->set_category_ids([$cats[$cat]]); $p->set_short_description($short); $p->set_description($long);
    $p->set_image_id(hvit_img($img, $theme_dir));
    $p->set_gallery_image_ids(array_values(array_filter(array_map(fn($g) => hvit_img($g, $theme_dir), $gallery))));
    $p->save();
    $log[] = 'produit: ' . $name . ' (#' . $p->get_id() . ')';
}

// 4. Produit variable (taille x couleur)
$ids = wc_get_products(['sku' => 'HV-JKT-VAR', 'limit' => 1, 'return' => 'ids', 'status' => 'any']);
$v = $ids ? new WC_Product_Variable($ids[0]) : new WC_Product_Variable();
$v->set_name('Shag Fur Jacket Custom'); $v->set_slug('shag-fur-jacket-custom'); $v->set_sku('HV-JKT-VAR'); $v->set_status('publish');
$v->set_category_ids([$cats['jackets']]); $v->set_image_id(hvit_img($G . 'shag-fur-jacket-custom.png', $theme_dir));
$v->set_short_description('Custom HVIT shag jacket offered by size and colour.');
$v->set_description('The signature faux-fur jacket in three stocked combinations. Each variation has its own price, SKU and inventory.');
$size = new WC_Product_Attribute(); $size->set_name('Size'); $size->set_options(['S', 'M', 'L']); $size->set_position(0); $size->set_visible(true); $size->set_variation(true);
$colour = new WC_Product_Attribute(); $colour->set_name('Colour'); $colour->set_options(['White', 'Black']); $colour->set_position(1); $colour->set_visible(true); $colour->set_variation(true);
$v->set_attributes([$size, $colour]); $vid = $v->save();
$existing = [];
foreach ($v->get_children() as $child) { $c = wc_get_product($child); if ($c) $existing[$c->get_sku()] = $c; }
foreach ([['S', 'White', 320, 5], ['M', 'White', 325, 4], ['L', 'Black', 330, 3]] as $i => [$s, $col, $price, $stock]) {
    $sku = 'HV-JKT-V' . ($i + 1);
    $var = $existing[$sku] ?? new WC_Product_Variation();
    $var->set_parent_id($vid); $var->set_sku($sku);
    $var->set_attributes(['size' => $s, 'colour' => $col]); $var->set_regular_price((string) $price);
    $var->set_manage_stock(true); $var->set_stock_quantity($stock); $var->set_stock_status('instock'); $var->save();
}
WC_Product_Variable::sync($vid);
$log[] = 'produit variable: Shag Fur Jacket Custom (#' . $vid . ')';

// 5. Images de catégorie
foreach (['jackets' => $G . 'black-shag-jacket.png', 'bottoms' => $G . 'thermal-cargo-trousers.png', 'footwear' => $G . 'yeti-ankle-boots.png'] as $slug => $img) {
    update_term_meta($cats[$slug], 'thumbnail_id', hvit_img($img, $theme_dir));
}

// 6. Anciennes catégories vides
$default = (int) get_option('default_product_cat');
foreach (array_unique($old_cats) as $tid) {
    if ((int) $tid === $default || in_array((int) $tid, $cats, true)) continue;
    $live = wc_get_products(['category' => [get_term($tid)->slug], 'limit' => 1, 'return' => 'ids']);
    if ($live) continue;
    $name = get_term($tid)->name;
    wp_delete_term($tid, 'product_cat');
    $log[] = 'catégorie supprimée: ' . $name;
}

wc_delete_product_transients();
echo implode("\n", $log) . "\nOK\n";
