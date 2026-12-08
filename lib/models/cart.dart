import 'package:flutter/foundation.dart';

import 'product.dart';

class CartItem {
  CartItem(this.product, {this.quantity = 1});

  /// Pour un produit variable, c'est la déclinaison choisie.
  final Product product;
  int quantity;

  double get total => product.price * quantity;
}

/// Panier niveau 1 : état partagé par tous les écrans.
class Cart extends ChangeNotifier {
  final Map<int, CartItem> _items = {};

  List<CartItem> get items => _items.values.toList();
  bool get isEmpty => _items.isEmpty;
  int get count => _items.values.fold(0, (n, i) => n + i.quantity);
  double get total => _items.values.fold(0.0, (s, i) => s + i.total);

  void add(Product p, {int quantity = 1}) {
    _items.update(
      p.id,
      (i) => i..quantity += quantity,
      ifAbsent: () => CartItem(p, quantity: quantity),
    );
    notifyListeners();
  }

  /// Retire une unité ; supprime la ligne quand la quantité atteint 0.
  void decrement(Product p) {
    final item = _items[p.id];
    if (item == null) return;
    if (item.quantity <= 1) {
      _items.remove(p.id);
    } else {
      item.quantity--;
    }
    notifyListeners();
  }

  void remove(Product p) {
    _items.remove(p.id);
    notifyListeners();
  }

  void clear() {
    _items.clear();
    notifyListeners();
  }
}

/// Instance unique partagée par toute l'application.
final cart = Cart();
