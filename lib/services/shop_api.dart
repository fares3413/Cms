import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config.dart';
import '../models/address.dart';
import '../models/cart.dart';
import '../models/category.dart';
import '../models/product.dart';

/// Erreur lisible par l'utilisateur.
class ApiException implements Exception {
  ApiException(this.message);
  final String message;

  @override
  String toString() => message;
}

/// Seul endroit de l'application qui connaît les adresses de l'API.
///
/// Utilise uniquement la Store API (/wc/store/v1) : publique, sans clé.
class ShopApi {
  ShopApi({http.Client? client, String? baseUrlOverride})
      : _client = client ?? http.Client(),
        _store = '${baseUrlOverride ?? baseUrl}/wp-json/wc/store/v1';

  static final instance = ShopApi();
  static const _timeout = Duration(seconds: 20);

  final http.Client _client;
  final String _store;

  /// Jeton de session du panier WooCommerce (niveau 2).
  String? _cartToken;

  Map<String, String> get _headers => {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Cart-Token': ?_cartToken,
      };

  // ---------------------------------------------------------------- Catalogue

  Future<ProductPage> fetchProducts({
    int page = 1,
    int perPage = productsPerPage,
    int? categoryId,
    String? search,
  }) async {
    final uri = Uri.parse('$_store/products').replace(queryParameters: {
      'page': '$page',
      'per_page': '$perPage',
      if (categoryId != null) 'category': '$categoryId',
      if (search != null && search.isNotEmpty) 'search': search,
    });
    final res = await _send(() => _client.get(uri, headers: _headers));
    final data = _decode(res, 'charger les produits') as List;
    return ProductPage(
      items: [for (final e in data) Product.fromJson(e as Map<String, dynamic>)],
      total: int.tryParse(res.headers['x-wp-total'] ?? '') ?? data.length,
      totalPages: int.tryParse(res.headers['x-wp-totalpages'] ?? '') ?? 1,
    );
  }

  /// Un produit (ou une déclinaison de produit variable) par son id.
  Future<Product> fetchProduct(int id) async {
    final res = await _send(
      () => _client.get(Uri.parse('$_store/products/$id'), headers: _headers),
    );
    return Product.fromJson(
      _decode(res, 'charger le produit') as Map<String, dynamic>,
    );
  }

  Future<List<Category>> fetchCategories() async {
    final res = await _send(
      () => _client.get(
        Uri.parse('$_store/products/categories'),
        headers: _headers,
      ),
    );
    final data = _decode(res, 'charger les catégories') as List;
    return [
      for (final e in data) Category.fromJson(e as Map<String, dynamic>),
    ].where((c) => c.count > 0).toList();
  }

  // ------------------------------------------------- Panier WooCommerce (niv. 2)

  /// Récupère le panier côté serveur (et un Cart-Token s'il n'y en a pas).
  Future<Map<String, dynamic>> getCart() async {
    final res = await _send(
      () => _client.get(Uri.parse('$_store/cart'), headers: _headers),
    );
    return _decode(res, 'charger le panier') as Map<String, dynamic>;
  }

  Future<void> addToCart(int productId, {int quantity = 1}) async {
    // Sans Cart-Token, WooCommerce exige un nonce : on ouvre d'abord une session.
    if (_cartToken == null) await getCart();
    final res = await _send(
      () => _client.post(
        Uri.parse('$_store/cart/add-item'),
        headers: _headers,
        body: jsonEncode({'id': productId, 'quantity': quantity}),
      ),
    );
    _decode(res, 'ajouter le produit au panier');
  }

  // ----------------------------------------------------- Commande (niveau 3)

  /// Envoie le panier local à WooCommerce puis passe la commande.
  /// Renvoie le numéro de commande visible dans l'administration.
  Future<int> placeOrder(List<CartItem> items, Address address) async {
    _cartToken = null; // nouveau panier serveur, vide
    for (final item in items) {
      await addToCart(item.product.id, quantity: item.quantity);
    }
    final res = await _send(
      () => _client.post(
        Uri.parse('$_store/checkout'),
        headers: _headers,
        body: jsonEncode({
          'billing_address': address.toJson(),
          'shipping_address': address.toJson(),
          'payment_method': 'cod', // paiement à la livraison
        }),
      ),
    );
    final data = _decode(res, 'passer la commande') as Map<String, dynamic>;
    _cartToken = null;
    return (data['order_id'] as num).toInt();
  }

  // ------------------------------------------------------------- Outils

  Future<http.Response> _send(Future<http.Response> Function() request) async {
    try {
      final res = await request().timeout(_timeout);
      _cartToken = res.headers['cart-token'] ?? _cartToken;
      return res;
    } on TimeoutException {
      throw ApiException('La boutique met trop de temps à répondre.');
    } catch (_) {
      throw ApiException(
        'Impossible de joindre la boutique. Vérifiez votre connexion.',
      );
    }
  }

  Object? _decode(http.Response res, String action) {
    Object? body;
    try {
      String text;
      try {
        text = utf8.decode(res.bodyBytes); // WordPress répond en UTF-8
      } on FormatException {
        text = res.body; // sinon, l'encodage annoncé par le serveur
      }
      body = jsonDecode(text);
    } on FormatException {
      body = null; // réponse non JSON (page HTML d'erreur, etc.)
    }
    if (res.statusCode >= 200 && res.statusCode < 300 && body != null) {
      return body;
    }
    final detail = body is Map && body['message'] is String
        ? ' : ${body['message']}'
        : '';
    throw ApiException(
      'Impossible de $action (erreur ${res.statusCode})$detail',
    );
  }
}
