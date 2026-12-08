<?php
if (!defined('ABSPATH')) { exit; }

function hvit_term(string $name, string $slug): int {
    $existing = get_term_by('slug', $slug, 'product_cat');
    if ($existing) return (int) $existing->term_id;
    $created = wp_insert_term($name, 'product_cat', ['slug' => $slug]);
    return is_wp_error($created) ? 0 : (int) $created['term_id'];
}

function hvit_attachment(string $filename): int {
    $existing = get_posts(['post_type' => 'attachment', 'posts_per_page' => 1, 'meta_key' => '_hvit_source', 'meta_value' => $filename]);
    if ($existing) return (int) $existing[0]->ID;
    $source = get_template_directory() . '/assets/hvit/' . $filename;
    if (!is_file($source)) return 0;
    $upload = wp_upload_bits($filename, null, file_get_contents($source));
    if (!empty($upload['error'])) return 0;
    $id = wp_insert_attachment([
        'post_mime_type' => wp_check_filetype($filename)['type'] ?: 'image/webp',
        'post_title' => ucwords(str_replace(['-', '_'], ' ', pathinfo($filename, PATHINFO_FILENAME))),
        'post_status' => 'inherit',
        'guid' => $upload['url'],
    ], $upload['file']);
    require_once ABSPATH . 'wp-admin/includes/image.php';
    wp_update_attachment_metadata($id, wp_generate_attachment_metadata($id, $upload['file']));
    update_post_meta($id, '_wp_attachment_image_alt', 'HVIT editorial product ' . pathinfo($filename, PATHINFO_FILENAME));
    update_post_meta($id, '_hvit_source', $filename);
    return (int) $id;
}

function hvit_simple(array $data): int {
    $found = wc_get_products(['sku' => $data['sku'], 'limit' => 1, 'return' => 'ids']);
    $product = $found ? new WC_Product_Simple($found[0]) : new WC_Product_Simple();
    $product->set_name($data['name']);
    $product->set_slug(sanitize_title($data['name']));
    $product->set_sku($data['sku']);
    $product->set_status('publish');
    $product->set_catalog_visibility('visible');
    $product->set_regular_price((string) $data['price']);
    $product->set_manage_stock(true);
    $product->set_stock_quantity((int) $data['stock']);
    $product->set_stock_status($data['stock'] > 0 ? 'instock' : 'outofstock');
    $product->set_category_ids([$data['category']]);
    $product->set_short_description($data['short']);
    $product->set_description($data['long']);
    $product->set_image_id(hvit_attachment($data['image']));
    $id = $product->save();
    if (!empty($data['sale'])) {
        $product->set_sale_price((string) $data['sale']);
        $product->set_date_on_sale_from((new DateTimeImmutable('-1 day'))->format('Y-m-d'));
        $product->set_date_on_sale_to((new DateTimeImmutable('+30 days'))->format('Y-m-d'));
        $product->save();
    }
    return $id;
}

$jackets = hvit_term('Jackets', 'jackets');
$bottoms = hvit_term('Bottoms', 'bottoms');
$footwear = hvit_term('Footwear', 'footwear');

$items = [
 ['name'=>'Black Shag Jacket','sku'=>'HV-JKT-002','price'=>310,'stock'=>9,'category'=>$jackets,'image'=>'coll-2.webp','short'=>'Black long-pile jacket cut for an oversized city silhouette.','long'=>'A dense faux-fur outer layer with dropped shoulders, a clean front and a soft cotton lining. Designed in Oslo and made for cold urban days.'],
 ['name'=>'Grey Shag Gilet','sku'=>'HV-GIL-001','price'=>260,'stock'=>7,'category'=>$jackets,'image'=>'coll-3.webp','short'=>'Layered grey faux-fur gilet with an architectural cut.','long'=>'A sleeveless winter layer with a high-volume pile and a straight body. Wear it over knitwear or under a technical shell.'],
 ['name'=>'Arctic Layered Jacket','sku'=>'HV-JKT-003','price'=>345,'stock'=>5,'category'=>$jackets,'image'=>'look-new.webp','short'=>'Statement outerwear combining shag texture and technical proportions.','long'=>'The Arctic Layered Jacket balances warmth, movement and a deliberately exaggerated silhouette. Finished with reinforced seams and a two-way zip.'],
 ['name'=>'Technical Shell Jacket','sku'=>'HV-JKT-004','price'=>295,'stock'=>11,'category'=>$jackets,'image'=>'jacket-tee.webp','short'=>'Light technical shell designed for layered winter looks.','long'=>'A lightweight city shell with a clean neckline, practical zip closure and enough volume for a hoodie or faux-fur layer.'],
 ['name'=>'Thermal Cargo Trousers','sku'=>'HV-BTM-002','price'=>195,'stock'=>12,'category'=>$bottoms,'image'=>'look3.webp','short'=>'Insulated cargo trousers with articulated knees.','long'=>'Warm quilted trousers with oversized side pockets, adjustable hems and a relaxed unisex fit. Built for daily winter wear.'],
 ['name'=>'Studio Wide Trousers','sku'=>'HV-BTM-003','price'=>180,'stock'=>0,'category'=>$bottoms,'image'=>'look2.webp','short'=>'Wide-leg trousers with a soft structured fall.','long'=>'A generous studio trouser with a clean waist and fluid leg. This product is intentionally out of stock for catalogue testing.'],
 ['name'=>'Yeti Ankle Boots','sku'=>'HV-FTW-002','price'=>220,'stock'=>8,'category'=>$footwear,'image'=>'story-2.webp','short'=>'Compact shag boot with a stable winter sole.','long'=>'An ankle-height version of the HVIT shag boot, lined for warmth and mounted on a lightweight gripped sole.'],
 ['name'=>'Arctic Platform Boots','sku'=>'HV-FTW-003','price'=>255,'stock'=>6,'category'=>$footwear,'image'=>'outfit-swap2.webp','short'=>'High-volume winter boot with a raised sole.','long'=>'A sculptural platform boot wrapped in soft faux fur. The gripped sole and padded lining make it practical beyond the studio.'],
];
foreach ($items as $item) hvit_simple($item);

// Normalize the original products.
$originals = [
  13 => ['sku'=>'HV-JKT-001','cat'=>$jackets,'stock'=>10,'image'=>'jacket.webp'],
  14 => ['sku'=>'HV-BTM-001','cat'=>$bottoms,'stock'=>15,'image'=>'cargo.webp'],
  15 => ['sku'=>'HV-FTW-001','cat'=>$footwear,'stock'=>8,'image'=>'boots.webp'],
];
foreach ($originals as $id => $cfg) {
    $p = wc_get_product($id); if (!$p) continue;
    if (!$p->get_sku()) $p->set_sku($cfg['sku']);
    $p->set_category_ids([$cfg['cat']]); $p->set_manage_stock(true); $p->set_stock_quantity($cfg['stock']);
    $p->set_image_id(hvit_attachment($cfg['image']));
    $galleries = [
        13 => ['story-1.webp','story-3.webp','editorial.webp'],
        14 => ['look2.webp','look3.webp','ugc2.webp'],
        15 => ['story-2.webp','outfit-swap2.webp','ugc4.webp'],
    ];
    $p->set_gallery_image_ids(array_values(array_filter(array_map('hvit_attachment', $galleries[$id]))));
    if ($id === 14) { $p->set_sale_price('168'); $p->set_date_on_sale_from((new DateTimeImmutable('-1 day'))->format('Y-m-d')); $p->set_date_on_sale_to((new DateTimeImmutable('+30 days'))->format('Y-m-d')); }
    $p->save();
}

// Variable product with two attributes and three stocked variations.
$found = wc_get_products(['sku'=>'HV-JKT-VAR','limit'=>1,'return'=>'ids']);
$variable = $found ? new WC_Product_Variable($found[0]) : new WC_Product_Variable();
$variable->set_name('Shag Fur Jacket Custom'); $variable->set_sku('HV-JKT-VAR'); $variable->set_status('publish');
$variable->set_category_ids([$jackets]); $variable->set_image_id(hvit_attachment('coll-jacket-1.webp'));
$variable->set_short_description('Custom HVIT shag jacket offered by size and colour.');
$variable->set_description('The signature faux-fur jacket in three stocked combinations. Each variation has its own price, SKU and inventory.');
$size = new WC_Product_Attribute(); $size->set_name('Size'); $size->set_options(['S','M','L']); $size->set_position(0); $size->set_visible(true); $size->set_variation(true);
$colour = new WC_Product_Attribute(); $colour->set_name('Colour'); $colour->set_options(['White','Black']); $colour->set_position(1); $colour->set_visible(true); $colour->set_variation(true);
$variable->set_attributes([$size,$colour]); $variable_id = $variable->save();
$existing_variations = $variable->get_children(); foreach ($existing_variations as $child) wp_delete_post($child, true);
foreach ([['S','White',320,5],['M','White',325,4],['L','Black',330,3]] as $i => $row) {
    $v = new WC_Product_Variation(); $v->set_parent_id($variable_id); $v->set_sku('HV-JKT-V'.($i+1));
    $v->set_attributes(['size'=>$row[0],'colour'=>$row[1]]); $v->set_regular_price((string)$row[2]);
    $v->set_manage_stock(true); $v->set_stock_quantity($row[3]); $v->set_stock_status('instock'); $v->save();
}
WC_Product_Variable::sync($variable_id);

update_option('woocommerce_currency', 'EUR');
update_option('woocommerce_prices_include_tax', 'yes');
update_option('woocommerce_calc_taxes', 'yes');
update_option('woocommerce_tax_based_on', 'shipping');
update_option('woocommerce_default_country', 'FR');
update_option('woocommerce_enable_guest_checkout', 'yes');
update_option('woocommerce_bacs_settings', ['enabled'=>'yes','title'=>'Virement bancaire','description'=>'Paiement de démonstration. La commande reste en attente jusqu’à validation.','instructions'=>'Utilisez uniquement des informations fictives pour ce projet.']);

global $wpdb;
$wpdb->delete($wpdb->prefix.'woocommerce_tax_rates', ['tax_rate_name'=>'TVA FR 20%']);
$wpdb->insert($wpdb->prefix.'woocommerce_tax_rates', ['tax_rate_country'=>'FR','tax_rate'=>'20.0000','tax_rate_name'=>'TVA FR 20%','tax_rate_priority'=>1,'tax_rate_compound'=>0,'tax_rate_shipping'=>1,'tax_rate_order'=>0,'tax_rate_class'=>'']);

$zone = new WC_Shipping_Zone();
foreach (WC_Shipping_Zones::get_zones() as $z) if ($z['zone_name'] === 'France') { $zone = new WC_Shipping_Zone($z['zone_id']); break; }
$zone->set_zone_name('France'); $zone->set_zone_order(1); $zone->save();
$zone->clear_locations(); $zone->add_location('FR','country');
if (!$zone->get_shipping_methods()) { $zone->add_shipping_method('flat_rate'); $zone->add_shipping_method('free_shipping'); }

$coupon_id = wc_get_coupon_id_by_code('HVIT10'); $coupon = new WC_Coupon($coupon_id ?: 0);
$coupon->set_code('HVIT10'); $coupon->set_discount_type('percent'); $coupon->set_amount(10); $coupon->set_minimum_amount(150); $coupon->set_date_expires((new DateTimeImmutable('+90 days'))->getTimestamp()); $coupon->save();

foreach ([
 'legal-notice'=>['Mentions légales','Éditeur fictif : HVIT Studio, Paris. Hébergement local de démonstration. Contact : contact@example.test.'],
 'terms-and-conditions'=>['Conditions générales de vente','Conditions de démonstration pour un projet pédagogique. Prix TTC, livraison en France, retour sous 30 jours.'],
 'privacy-policy'=>['Politique de confidentialité','Les données fictives de commande servent uniquement aux tests du projet. Aucun suivi publicitaire ni partage commercial.'],
] as $slug => $page) {
    $existing = get_page_by_path($slug); $id = $existing ? $existing->ID : 0;
    wp_insert_post(['ID'=>$id,'post_type'=>'page','post_status'=>'publish','post_name'=>$slug,'post_title'=>$page[0],'post_content'=>$page[1]]);
}

echo "HVIT store configured\n";
