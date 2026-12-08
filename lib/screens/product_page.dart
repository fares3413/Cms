import 'package:flutter/material.dart';

import '../models/cart.dart';
import '../models/content.dart';
import '../models/product.dart';
import '../services/cms_api.dart';
import '../services/shop_api.dart';
import '../widgets/cart_button.dart';
import '../widgets/intensity_scale.dart';
import '../widgets/price_tag.dart';
import '../widgets/product_image.dart';
import 'cart_page.dart';

/// Détail d'un produit : prix, stock et déclinaisons viennent de WooCommerce,
/// la fiche de dégustation vient de Strapi (si elle existe).
class ProductDetailPage extends StatefulWidget {
  const ProductDetailPage({
    super.key,
    required this.product,
    this.api,
    this.cms,
  });

  final Product product;
  final ShopApi? api;
  final CmsApi? cms;

  @override
  State<ProductDetailPage> createState() => _ProductDetailPageState();
}

class _ProductDetailPageState extends State<ProductDetailPage> {
  late final ShopApi _api = widget.api ?? ShopApi.instance;
  late final CmsApi _cms = widget.cms ?? CmsApi.instance;

  VariationRef? _selected;
  Product? _variation;
  bool _loadingVariation = false;
  Object? _variationError;
  Fiche? _fiche;

  Product get _parent => widget.product;

  /// Produit réellement ajouté au panier.
  Product? get _purchasable => _parent.isVariable ? _variation : _parent;

  @override
  void initState() {
    super.initState();
    _cms.fiche(_parent.sku).then((f) {
      if (mounted && f != null) setState(() => _fiche = f);
    });
  }

  Future<void> _selectVariation(VariationRef ref) async {
    setState(() {
      _selected = ref;
      _variation = null;
      _variationError = null;
      _loadingVariation = true;
    });
    try {
      final v = await _api.fetchProduct(ref.id);
      if (!mounted || _selected != ref) return;
      setState(() => _variation = v.asVariationOf(_parent, ref.label));
    } catch (e) {
      if (!mounted || _selected != ref) return;
      setState(() => _variationError = e);
    } finally {
      if (mounted && _selected == ref) {
        setState(() => _loadingVariation = false);
      }
    }
  }

  void _addToCart() {
    final p = _purchasable;
    if (p == null) return;
    cart.add(p);
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text('${p.name} ajouté au panier'),
          action: SnackBarAction(
            label: 'Voir le panier',
            onPressed: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const CartPage()),
            ),
          ),
        ),
      );
  }

  @override
  Widget build(BuildContext context) {
    final shown = _variation ?? _parent;
    return Scaffold(
      appBar: AppBar(actions: const [CartButton(), SizedBox(width: 4)]),
      body: LayoutBuilder(
        builder: (context, constraints) {
          final wide = constraints.maxWidth >= 840;
          final gallery = _Gallery(tag: 'product-${_parent.id}', product: shown);
          final details = _buildDetails(context, shown);
          if (wide) {
            return Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 1100),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(24, 8, 12, 24),
                        child: gallery,
                      ),
                    ),
                    Expanded(
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.fromLTRB(20, 8, 32, 40),
                        child: details,
                      ),
                    ),
                  ],
                ),
              ),
            );
          }
          return ListView(
            padding: const EdgeInsets.only(bottom: 40),
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: gallery,
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 20, 20, 0),
                child: details,
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildDetails(BuildContext context, Product shown) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final fiche = _fiche;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(_parent.name, style: theme.textTheme.headlineMedium),
        if (fiche != null && fiche.origine.isNotEmpty) ...[
          const SizedBox(height: 6),
          Text(fiche.origine, style: theme.textTheme.bodyMedium?.copyWith(
            color: scheme.onSurfaceVariant,
          )),
        ],
        const SizedBox(height: 16),
        PriceTag(shown, style: theme.textTheme.headlineSmall),
        const SizedBox(height: 6),
        Row(
          children: [
            Icon(
              shown.inStock ? Icons.circle : Icons.circle_outlined,
              size: 10,
              color: shown.inStock ? scheme.secondary : scheme.onSurfaceVariant,
            ),
            const SizedBox(width: 8),
            Text(
              shown.inStock ? 'En stock' : 'Rupture de stock',
              style: theme.textTheme.bodyMedium,
            ),
          ],
        ),
        if (_parent.isVariable) ...[
          const SizedBox(height: 24),
          Text('Choisissez une option', style: theme.textTheme.titleMedium),
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final v in _parent.variations)
                ChoiceChip(
                  label: Text(v.label),
                  selected: _selected == v,
                  onSelected: (_) => _selectVariation(v),
                ),
            ],
          ),
          if (_loadingVariation)
            const Padding(
              padding: EdgeInsets.only(top: 12),
              child: LinearProgressIndicator(),
            ),
          if (_variationError != null)
            Padding(
              padding: const EdgeInsets.only(top: 12),
              child: Text(
                '$_variationError',
                style: TextStyle(color: scheme.error),
              ),
            ),
        ],
        const SizedBox(height: 24),
        FilledButton.icon(
          onPressed: _purchasable != null && _purchasable!.inStock
              ? _addToCart
              : null,
          icon: const Icon(Icons.add_shopping_cart),
          label: Text(_buttonLabel),
        ),
        if (fiche != null) ...[
          const SizedBox(height: 32),
          _TastingNotes(fiche),
        ],
        if (_parent.description.isNotEmpty) ...[
          const SizedBox(height: 28),
          Text(_parent.description, style: theme.textTheme.bodyLarge),
        ],
        if (_parent.longDescription.isNotEmpty &&
            _parent.longDescription != _parent.description) ...[
          const SizedBox(height: 16),
          Text(_parent.longDescription, style: theme.textTheme.bodyMedium),
        ],
      ],
    );
  }

  String get _buttonLabel {
    if (_parent.isVariable && _selected == null) return 'Choisissez une option';
    final p = _purchasable;
    if (p != null && !p.inStock) return 'Rupture de stock';
    return 'Ajouter au panier';
  }
}

class _Gallery extends StatelessWidget {
  const _Gallery({required this.tag, required this.product});

  final String tag;
  final Product product;

  @override
  Widget build(BuildContext context) {
    final images = product.images;
    return AspectRatio(
      aspectRatio: 1,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(6),
        child: Hero(
          tag: tag,
          child: images.length <= 1
              ? ProductImage(images.isEmpty ? null : images.first)
              : PageView(
                  children: [for (final url in images) ProductImage(url)],
                ),
        ),
      ),
    );
  }
}

/// La fiche de dégustation (Strapi), présentée comme l'étiquette d'un sachet.
class _TastingNotes extends StatelessWidget {
  const _TastingNotes(this.fiche);

  final Fiche fiche;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final rows = <Widget>[
      if (fiche.intensite != null)
        _row(context, 'Intensité', IntensityScale(fiche.intensite!)),
      if (fiche.preparation.isNotEmpty)
        _row(context, 'Préparation',
            Text(fiche.preparation, style: theme.textTheme.bodyMedium)),
    ];
    return DecoratedBox(
      decoration: BoxDecoration(
        color: scheme.surfaceContainerLowest,
        border: Border.all(color: scheme.onSurface, width: 1.2),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (fiche.notes.isNotEmpty) ...[
              Text('En tasse', style: theme.textTheme.bodySmall),
              const SizedBox(height: 4),
              Text(fiche.notes, style: theme.textTheme.headlineSmall),
            ],
            for (final r in rows) ...[
              const SizedBox(height: 14),
              const Divider(),
              const SizedBox(height: 14),
              r,
            ],
            if (fiche.histoire.isNotEmpty) ...[
              const SizedBox(height: 14),
              const Divider(),
              const SizedBox(height: 14),
              Text(
                fiche.histoire,
                style: theme.textTheme.bodyMedium?.copyWith(
                  fontStyle: FontStyle.italic,
                  color: scheme.onSurfaceVariant,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _row(BuildContext context, String label, Widget value) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: 104,
          child: Text(label, style: Theme.of(context).textTheme.bodySmall),
        ),
        Expanded(
          child: Align(alignment: Alignment.centerLeft, child: value),
        ),
      ],
    );
  }
}
