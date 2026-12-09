<?php get_header(); ?>
<main id="main" class="hvit-content">
    <h1><?php printf(esc_html__('Search results for “%s”', 'hvit-commerce'), esc_html(get_search_query())); ?></h1>
    <?php if (have_posts()) : while (have_posts()) : the_post(); ?>
        <article <?php post_class('hvit-search-result'); ?>><h2><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h2><?php the_excerpt(); ?></article>
    <?php endwhile; the_posts_pagination(); else : ?><p><?php esc_html_e('No results found.', 'hvit-commerce'); ?></p><?php endif; ?>
</main>
<?php get_footer(); ?>
