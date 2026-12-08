import '../utils/format.dart';

/// Catégorie renvoyée par /wp-json/wc/store/v1/products/categories.
class Category {
  const Category({
    required this.id,
    required this.name,
    required this.count,
    this.imageUrl,
  });

  final int id;
  final String name;
  final int count;
  final String? imageUrl;

  factory Category.fromJson(Map<String, dynamic> json) => Category(
        id: json['id'] as int,
        name: stripHtml(json['name'] as String?),
        count: (json['count'] as num?)?.toInt() ?? 0,
        imageUrl: (json['image'] as Map?)?['src'] as String?,
      );
}
