// Contenus éditoriaux gérés dans Strapi (le prix, le stock et le panier
// restent chez WooCommerce).

/// Fiche produit d'un vêtement, reliée par son SKU WooCommerce.
class Fiche {
  const Fiche({
    required this.sku,
    this.fabrication = '',
    this.matiere = '',
    this.chaleur,
    this.entretien = '',
    this.histoire = '',
  });

  final String sku;

  /// Où la pièce est dessinée et fabriquée.
  final String fabrication;

  /// Matières principales, affichées aussi sur la carte du catalogue.
  final String matiere;

  /// Indice de chaleur de 1 (léger) à 5 (grand froid) ; facultatif.
  final int? chaleur;
  final String entretien;
  final String histoire;

  factory Fiche.fromJson(Map<String, dynamic> json) => Fiche(
        sku: json['sku'] as String? ?? '',
        fabrication: json['fabrication'] as String? ?? '',
        matiere: json['matiere'] as String? ?? '',
        chaleur: (json['chaleur'] as num?)?.toInt().clamp(1, 5),
        entretien: json['entretien'] as String? ?? '',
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
