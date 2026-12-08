import 'package:flutter/material.dart';

import '../models/category.dart';
import '../models/content.dart';
import '../models/product.dart';
import '../services/cms_api.dart';
import '../services/shop_api.dart';
import '../widgets/cart_button.dart';
import '../widgets/error_view.dart';
import '../widgets/price_tag.dart';
import '../widgets/product_image.dart';
import 'product_page.dart';

/// Écran principal : bandeau éditorial (Strapi), filtre par catégorie,
/// grille de produits (WooCommerce), pagination au défilement.
class CatalogPage extends StatefulWidget {
  const CatalogPage({super.key, this.api, this.cms});

  /// Injectés dans les tests ; sinon les instances partagées.
  final ShopApi? api;
  final CmsApi? cms;

  @override
  State<CatalogPage> createState() => _CatalogPageState();
}

class _CatalogPageState extends State<CatalogPage> {
  late final ShopApi _api = widget.api ?? ShopApi.instance;
  late final CmsApi _cms = widget.cms ?? CmsApi.instance;
  final _scroll = ScrollController();

  List<Category> _categories = [];
  int? _categoryId;

  Accueil? _accueil;
  Map<String, Fiche> _fiches = const {};

  final List<Product> _products = [];
  int _page = 0;
  int _totalPages = 1;
  bool _loading = false;
  Object? _error;

  /// Incrémenté à chaque rechargement pour ignorer les réponses périmées.
  int _generation = 0;

  bool get _hasMore => _page < _totalPages;

  @override
  void initState() {
    super.initState();
    _scroll.addListener(_onScroll);
    _loadCategories();
    _loadEditorial();
    _reload();
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (_scroll.position.extentAfter < 400 &&
        !_loading &&
        _hasMore &&
        _error == null) {
      _loadNextPage();
    }
  }

  Future<void> _loadCategories() async {
    try {
      final cats = await _api.fetchCategories();
      if (mounted) setState(() => _categories = cats);
    } catch (_) {
      // Le filtre est facultatif : le catalogue reste utilisable sans lui.
    }
  }

  /// Contenus Strapi : facultatifs, la page s'affiche sans eux.
  Future<void> _loadEditorial() async {
    final results = await Future.wait([_cms.accueil(), _cms.fiches()]);
    if (!mounted) return;
    setState(() {
      _accueil = results[0] as Accueil?;
      _fiches = results[1] as Map<String, Fiche>;
    });
  }

  Future<void> _reload() {
    _generation++;
    setState(() {
      _products.clear();
      _page = 0;
      _totalPages = 1;
      _error = null;
      _loading = false;
    });
    if (_fiches.isEmpty) _loadEditorial();
    return _loadNextPage();
  }

  Future<void> _loadNextPage() async {
    if (_loading) return;
    final generation = _generation;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final result = await _api.fetchProducts(
        page: _page + 1,
        categoryId: _categoryId,
      );
      if (!mounted || generation != _generation) return;
      setState(() {
        _products.addAll(result.items);
        _page++;
        _totalPages = result.totalPages;
      });
    } catch (e) {
      if (!mounted || generation != _generation) return;
      setState(() => _error = e);
    } finally {
      if (mounted && generation == _generation) {
        setState(() => _loading = false);
      }
    }
  }

  void _selectCategory(int? id) {
    if (id == _categoryId) return;
    _categoryId = id;
    _reload();
  }

  void _open(Product product) => Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => ProductDetailPage(product: product, cms: _cms),
        ),
      );

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Boutique'),
        actions: const [CartButton(), SizedBox(width: 4)],
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    // 1. Premier chargement
    if (_products.isEmpty && _loading) {
      return const Center(child: CircularProgressIndicator());
    }
    // 2. Erreur sans aucune donnée
    if (_products.isEmpty && _error != null) {
      return ErrorView(error: _error!, onRetry: _reload);
    }

    final featured = _featuredProduct;
    return RefreshIndicator(
      onRefresh: _reload,
      child: CustomScrollView(
        controller: _scroll,
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          if (_accueil != null && _categoryId == null)
            SliverToBoxAdapter(
              child: _Banner(
                accueil: _accueil!,
                featured: featured,
                onOpen: featured == null ? null : () => _open(featured),
              ),
            ),
          if (_categories.isNotEmpty)
            SliverToBoxAdapter(child: _buildCategoryTabs()),
          // 3. Liste vide
          if (_products.isEmpty)
            const SliverFillRemaining(
              hasScrollBody: false,
              child: Center(child: Text('Aucun produit dans cette catégorie.')),
            )
          // 4. Données
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
              sliver: SliverGrid.builder(
                gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
                  maxCrossAxisExtent: 260,
                  mainAxisSpacing: 28,
                  crossAxisSpacing: 16,
                  childAspectRatio: 0.64,
                ),
                itemCount: _products.length,
                itemBuilder: (context, i) {
                  final p = _products[i];
                  return _ProductCard(
                    product: p,
                    fiche: _fiches[p.sku],
                    onTap: () => _open(p),
                  );
                },
              ),
            ),
          SliverToBoxAdapter(child: _buildFooter()),
        ],
      ),
    );
  }

  Product? get _featuredProduct {
    final sku = _accueil?.skuVedette ?? '';
    if (sku.isEmpty) return null;
    for (final p in _products) {
      if (p.sku == sku) return p;
    }
    return null;
  }

  Widget _buildCategoryTabs() {
    return SizedBox(
      height: 56,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 8),
        children: [
          _CategoryTab(
            label: 'Tout',
            selected: _categoryId == null,
            onTap: () => _selectCategory(null),
          ),
          for (final c in _categories)
            _CategoryTab(
              label: c.name,
              selected: _categoryId == c.id,
              onTap: () => _selectCategory(c.id),
            ),
        ],
      ),
    );
  }

  Widget _buildFooter() {
    if (_loading) {
      return const Padding(
        padding: EdgeInsets.all(24),
        child: Center(child: CircularProgressIndicator()),
      );
    }
    if (_error != null) {
      return Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            Text('$_error', textAlign: TextAlign.center),
            TextButton(
              onPressed: _loadNextPage,
              child: const Text('Réessayer'),
            ),
          ],
        ),
      );
    }
    return const SizedBox(height: 32);
  }
}

/// Bandeau éditorial venant de Strapi (type unique « Accueil »).
class _Banner extends StatelessWidget {
  const _Banner({required this.accueil, this.featured, this.onOpen});

  final Accueil accueil;
  final Product? featured;
  final VoidCallback? onOpen;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final text = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(accueil.titre, style: theme.textTheme.displaySmall),
        if (accueil.texte.isNotEmpty) ...[
          const SizedBox(height: 12),
          ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 460),
            child: Text(accueil.texte, style: theme.textTheme.bodyLarge),
          ),
        ],
        if (onOpen != null) ...[
          const SizedBox(height: 20),
          OutlinedButton(
            onPressed: onOpen,
            child: Text('Découvrir ${featured!.name}'),
          ),
        ],
      ],
    );

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: theme.colorScheme.surfaceContainerHigh,
          borderRadius: BorderRadius.circular(6),
        ),
        child: LayoutBuilder(
          builder: (context, constraints) {
            final wide = constraints.maxWidth >= 560;
            final image = featured?.imageUrl;
            if (!wide || image == null) {
              return Padding(padding: const EdgeInsets.all(24), child: text);
            }
            return Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.all(32),
                    child: text,
                  ),
                ),
                SizedBox(
                  width: constraints.maxWidth * 0.38,
                  child: AspectRatio(
                    aspectRatio: 1,
                    child: ClipRRect(
                      borderRadius: const BorderRadius.horizontal(
                        right: Radius.circular(6),
                      ),
                      child: ProductImage(image),
                    ),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _CategoryTab extends StatelessWidget {
  const _CategoryTab({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    return Semantics(
      selected: selected,
      button: true,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(6),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10),
          child: Center(
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              padding: const EdgeInsets.only(bottom: 4),
              decoration: BoxDecoration(
                border: Border(
                  bottom: BorderSide(
                    width: 2,
                    color: selected ? scheme.primary : Colors.transparent,
                  ),
                ),
              ),
              child: Text(
                label,
                style: theme.textTheme.titleLarge?.copyWith(
                  color: selected ? scheme.onSurface : scheme.onSurfaceVariant,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _ProductCard extends StatelessWidget {
  const _ProductCard({required this.product, this.fiche, required this.onTap});

  final Product product;
  final Fiche? fiche;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final notes = fiche?.matiere ?? '';
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(6),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          AspectRatio(
            aspectRatio: 1,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(6),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  Hero(
                    tag: 'product-${product.id}',
                    child: ProductImage(product.imageUrl),
                  ),
                  if (product.onSale)
                    Positioned(
                      top: 10,
                      left: 10,
                      child: _Badge(
                        'Promo',
                        theme.colorScheme.primary,
                        theme.colorScheme.onPrimary,
                      ),
                    ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          Text(
            product.name,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: theme.textTheme.titleLarge,
          ),
          if (notes.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(
              notes,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: theme.textTheme.bodySmall,
            ),
          ],
          const Spacer(),
          if (product.inStock)
            PriceTag(product, style: theme.textTheme.titleMedium)
          else
            Text(
              'Rupture de stock',
              style: theme.textTheme.titleMedium
                  ?.copyWith(color: theme.colorScheme.onSurfaceVariant),
            ),
        ],
      ),
    );
  }
}

class _Badge extends StatelessWidget {
  const _Badge(this.text, this.background, this.foreground);

  final String text;
  final Color background;
  final Color foreground;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(4),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
        child: Text(
          text,
          style: Theme.of(context)
              .textTheme
              .labelMedium
              ?.copyWith(color: foreground, fontWeight: FontWeight.w600),
        ),
      ),
    );
  }
}
