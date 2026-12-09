<?php get_header(); ?>
<main id="main" class="hvit-empty">
    <p>404</p><h1><?php esc_html_e('Nothing here.', 'hvit-commerce'); ?></h1>
    <a class="button" href="<?php echo esc_url(home_url('/')); ?>"><?php esc_html_e('Return home', 'hvit-commerce'); ?></a>
</main>
<?php get_footer(); ?>
