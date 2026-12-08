import '../utils/format.dart';

/// Une déclinaison d'un produit variable (ex. "Rouge / M").
class VariationRef {
  const VariationRef({required this.id, required this.label});

  final int id;
  final String label;
}

/// Produit tel que renvoyé par /wp-json/wc/store/v1/products.
class Product {
  const Product({
    required this.id,
    this.sku = '',
    required this.name,
    required this.type,
    required this.description,
    required this.longDescription,
    required this.images,
    required this.price,
    required this.regularPrice,
    required this.minPrice,
    required this.maxPrice,
    required this.onSale,
    required this.inStock,
    required this.categoryIds,
    required this.variations,
  });

  final int id;

  /// Référence WooCommerce ; sert de clé pour retrouver la fiche Strapi.
  final String sku;
  final String name;

  /// "simple", "variable", "variation"…
  final String type;
  final String description;
  final String longDescription;
  final List<String> images;
  final double price;
  final double regularPrice;

  /// Pour un produit variable : prix le plus bas et le plus haut.
  final double minPrice;
  final double maxPrice;
  final bool onSale;
  final bool inStock;
  final List<int> categoryIds;
  final List<VariationRef> variations;

  String? get imageUrl => images.isEmpty ? null : images.first;
  bool get isVariable => type == 'variable' && variations.isNotEmpty;

  String get priceLabel {
    if (isVariable && minPrice != maxPrice) {
      return 'À partir de ${formatEuros(minPrice)}';
    }
    return formatEuros(price);
  }

  String get regularPriceLabel => formatEuros(regularPrice);

  /// Déclinaison affichée dans le panier : "T-shirt – Rouge / M",
  /// avec les images du produit parent si elle n'en a pas.
  Product asVariationOf(Product parent, String label) => Product(
        id: id,
        sku: sku.isEmpty ? parent.sku : sku,
        name: '${parent.name} – $label',
        type: type,
        description: description.isEmpty ? parent.description : description,
        longDescription: longDescription,
        images: images.isEmpty ? parent.images : images,
        price: price,
        regularPrice: regularPrice,
        minPrice: minPrice,
        maxPrice: maxPrice,
        onSale: onSale,
        inStock: inStock,
        categoryIds: parent.categoryIds,
        variations: const [],
      );

  factory Product.fromJson(Map<String, dynamic> json) {
    final prices = (json['prices'] as Map?)?.cast<String, dynamic>() ?? {};
    final unit = (prices['currency_minor_unit'] as num?)?.toInt() ?? 2;
    double amount(Object? v) => parseMinorAmount(v, unit);

    final price = amount(prices['price']);
    final regular = prices['regular_price'] == null ||
            '${prices['regular_price']}'.isEmpty
        ? price
        : amount(prices['regular_price']);
    final range = (prices['price_range'] as Map?)?.cast<String, dynamic>();

    final images = [
      for (final img in (json['images'] as List? ?? const []))
        if (img is Map && img['src'] is String) img['src'] as String,
    ];

    // Libellés lisibles des attributs : slug "rouge" -> "Rouge".
    final termNames = <String, String>{};
    for (final attr in (json['attributes'] as List? ?? const [])) {
      for (final term in ((attr as Map)['terms'] as List? ?? const [])) {
        final t = term as Map;
        termNames['${t['slug']}'] = stripHtml('${t['name']}');
      }
    }
    final variations = [
      for (final v in (json['variations'] as List? ?? const []))
        VariationRef(
          id: (v as Map)['id'] as int,
          label: [
            for (final a in (v['attributes'] as List? ?? const []))
              (a as Map)['value'] == null || '${a['value']}'.isEmpty
                  ? 'Tous'
                  : termNames['${a['value']}'] ?? '${a['value']}',
          ].join(' / '),
        ),
    ];

    return Product(
      id: json['id'] as int,
      sku: json['sku'] as String? ?? '',
      name: stripHtml(json['name'] as String?),
      type: json['type'] as String? ?? 'simple',
      description: stripHtml(json['short_description'] as String?),
      longDescription: stripHtml(json['description'] as String?),
      images: images,
      price: price,
      regularPrice: regular,
      minPrice: range == null ? price : amount(range['min_amount']),
      maxPrice: range == null ? price : amount(range['max_amount']),
      onSale: json['on_sale'] as bool? ?? false,
      inStock: json['is_in_stock'] as bool? ?? true,
      categoryIds: [
        for (final c in (json['categories'] as List? ?? const []))
          (c as Map)['id'] as int,
      ],
      variations: variations,
    );
  }
}

/// Une page de résultats + les infos de pagination (en-têtes X-WP-*).
class ProductPage {
  const ProductPage({
    required this.items,
    required this.total,
    required this.totalPages,
  });

  final List<Product> items;
  final int total;
  final int totalPages;
}
