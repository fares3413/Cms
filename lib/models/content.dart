// Contenus éditoriaux gérés dans Strapi (le prix, le stock et le panier
// restent chez WooCommerce).

/// Fiche de dégustation d'un produit, reliée par son SKU WooCommerce.
class Fiche {
  const Fiche({
    required this.sku,
    this.origine = '',
    this.notes = '',
    this.intensite,
    this.preparation = '',
    this.histoire = '',
  });

  final String sku;
  final String origine;
  final String notes;

  /// De 1 (doux) à 5 (corsé) ; absent pour les accessoires.
  final int? intensite;
  final String preparation;
  final String histoire;

  factory Fiche.fromJson(Map<String, dynamic> json) => Fiche(
        sku: json['sku'] as String? ?? '',
        origine: json['origine'] as String? ?? '',
        notes: json['notes'] as String? ?? '',
        intensite: (json['intensite'] as num?)?.toInt().clamp(1, 5),
        preparation: json['preparation'] as String? ?? '',
        histoire: json['histoire'] as String? ?? '',
      );
}

/// Bandeau affiché en tête du catalogue.
class Accueil {
  const Accueil({required this.titre, this.texte = '', this.skuVedette = ''});

  final String titre;
  final String texte;

  /// Produit mis en avant (SKU WooCommerce), facultatif.
  final String skuVedette;

  factory Accueil.fromJson(Map<String, dynamic> json) => Accueil(
        titre: json['titre'] as String? ?? '',
        texte: json['texte'] as String? ?? '',
        skuVedette: json['skuVedette'] as String? ?? '',
      );
}
