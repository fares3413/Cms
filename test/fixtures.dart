/// Réponses JSON fictives au format de la Store API WooCommerce.
Map<String, dynamic> productJson({
  int id = 1,
  String name = 'T-shirt &#8211; Bio',
  String price = '1999',
  String regular = '2499',
  bool onSale = true,
  bool inStock = true,
  String type = 'simple',
  List<Map<String, dynamic>> images = const [],
  Map<String, dynamic>? priceRange,
  List<Map<String, dynamic>> variations = const [],
  List<Map<String, dynamic>> attributes = const [],
}) =>
    {
      'id': id,
      'name': name,
      'type': type,
      'short_description': '<p>Coton <strong>bio</strong> &amp; doux</p>',
      'description': '',
      'images': images,
      'prices': {
        'price': price,
        'regular_price': regular,
        'sale_price': price,
        'price_range': priceRange,
        'currency_code': 'EUR',
        'currency_minor_unit': 2,
      },
      'on_sale': onSale,
      'is_in_stock': inStock,
      'categories': [
        {'id': 12, 'name': 'Vêtements'},
      ],
      'attributes': attributes,
      'variations': variations,
    };
