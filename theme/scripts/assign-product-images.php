<?php
/** Assign the generated HVIT catalogue images to WooCommerce products. */

if (!defined('ABSPATH')) {
    exit(1);
}

$images = [
    13 => 'shaggy-fur-jacket.png',
    14 => 'quilted-cargo-trousers.png',
    15 => 'shaggy-fur-boots.png',
    17 => 'black-shag-jacket.png',
    18 => 'grey-shag-gilet.png',
    19 => 'arctic-layered-jacket.png',
    20 => 'technical-shell-jacket.png',
    21 => 'thermal-cargo-trousers.png',
    22 => 'studio-wide-trousers.png',
    23 => 'yeti-ankle-boots.png',
    24 => 'arctic-platform-boots.png',
    25 => 'shag-fur-jacket-custom.png',
];

require_once ABSPATH . 'wp-admin/includes/image.php';

foreach ($images as $product_id => $filename) {
    $source = get_template_directory() . '/assets/products-generated/' . $filename;
    if (!is_readable($source)) {
        WP_CLI::warning("Missing image: {$source}");
        continue;
    }

    $existing = get_posts([
        'post_type' => 'attachment',
        'post_status' => 'inherit',
        'meta_key' => '_hvit_generated_source',
        'meta_value' => $filename,
        'posts_per_page' => 1,
        'fields' => 'ids',
    ]);

    if ($existing) {
        $attachment_id = (int) $existing[0];
    } else {
        $uploads = wp_upload_dir();
        $target_name = wp_unique_filename($uploads['path'], $filename);
        $target = trailingslashit($uploads['path']) . $target_name;
        if (!copy($source, $target)) {
            WP_CLI::warning("Unable to copy: {$filename}");
            continue;
        }

        $type = wp_check_filetype($target_name);
        $attachment_id = wp_insert_attachment([
            'post_mime_type' => $type['type'],
            'post_title' => get_the_title($product_id),
            'post_status' => 'inherit',
        ], $target, $product_id);
        wp_update_attachment_metadata($attachment_id, wp_generate_attachment_metadata($attachment_id, $target));
        update_post_meta($attachment_id, '_hvit_generated_source', $filename);
    }

    update_post_meta($attachment_id, '_wp_attachment_image_alt', get_the_title($product_id) . ' — HVIT studio product photograph');
    set_post_thumbnail($product_id, $attachment_id);
    WP_CLI::log("Assigned {$filename} to product {$product_id}");
}

WP_CLI::success('All generated product images are assigned.');
