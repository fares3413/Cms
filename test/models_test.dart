import 'package:boutique_app/models/cart.dart';
import 'package:boutique_app/models/product.dart';
import 'package:boutique_app/utils/format.dart';
import 'package:flutter_test/flutter_test.dart';

import 'fixtures.dart';

void main() {
  group('Product.fromJson', () {
    test('convertit les prix en centimes et nettoie le HTML', () {
      final p = Product.fromJson(productJson(
        images: [
          {'src': 'https://exemple.test/a.jpg'},
        ],
      ));
      expect(p.price, 19.99);
      expect(p.regularPrice, 24.99);
      expect(p.priceLabel, '19,99 €');
      expect(p.name, 'T-shirt – Bio');
      expect(p.description, 'Coton bio & doux');
      expect(p.imageUrl, 'https://exemple.test/a.jpg');
      expect(p.onSale, isTrue);
      expect(p.categoryIds, [12]);
    });

    test('4500 avec 2 décimales = 45,00 € (question de révision 3)', () {
      final p = Product.fromJson(productJson(price: '4500', regular: '4500'));
      expect(p.priceLabel, '45,00 €');
    });

    test('sans image, imageUrl est null', () {
      expect(Product.fromJson(productJson()).imageUrl, isNull);
    });

    test('produit variable : fourchette de prix et libellés lisibles', () {
      final p = Product.fromJson(productJson(
        type: 'variable',
        priceRange: {'min_amount': '1500', 'max_amount': '2000'},
        attributes: [
          {
            'name': 'Couleur',
            'terms': [
              {'id': 1, 'name': 'Rouge', 'slug': 'rouge'},
            ],
          },
          {
            'name': 'Taille',
            'terms': [
              {'id': 2, 'name': 'M', 'slug': 'm'},
            ],
          },
        ],
        variations: [
          {
            'id': 101,
            'attributes': [
              {'name': 'Couleur', 'value': 'rouge'},
              {'name': 'Taille', 'value': 'm'},
            ],
          },
        ],
      ));
      expect(p.isVariable, isTrue);
      expect(p.priceLabel, 'À partir de 15,00 €');
      expect(p.variations.single.id, 101);
      expect(p.variations.single.label, 'Rouge / M');
    });
  });

  group('format', () {
    test('formatEuros', () => expect(formatEuros(5), '5,00 €'));
    test('stripHtml gère null et entités numériques', () {
      expect(stripHtml(null), '');
      expect(stripHtml('Caf&#233; &#x2615;'), 'Café ☕');
    });
  });

  group('Cart', () {
    test('ajout, quantité, total, suppression', () {
      final cart = Cart();
      final a = Product.fromJson(productJson(id: 1, price: '1000'));
      final b = Product.fromJson(productJson(id: 2, price: '250'));
      var notified = 0;
      cart.addListener(() => notified++);

      cart.add(a);
      cart.add(a);
      cart.add(b);
      expect(cart.count, 3);
      expect(cart.total, closeTo(22.5, 1e-9));
      expect(cart.items.length, 2);

      cart.decrement(a);
      expect(cart.count, 2);
      cart.decrement(a);
      expect(cart.items.length, 1);

      cart.remove(b);
      expect(cart.isEmpty, isTrue);
      expect(notified, 6);
    });
  });
}
