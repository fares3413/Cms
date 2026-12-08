import 'dart:convert';

import 'package:boutique_app/models/address.dart';
import 'package:boutique_app/models/cart.dart';
import 'package:boutique_app/models/product.dart';
import 'package:boutique_app/services/shop_api.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

import 'fixtures.dart';

http.Response json(Object body, {int status = 200, Map<String, String>? headers}) =>
    http.Response(
      jsonEncode(body),
      status,
      headers: {'content-type': 'application/json; charset=utf-8', ...?headers},
    );

void main() {
  const base = 'https://boutique.test';

  test('fetchProducts : URL, filtre catégorie et pagination', () async {
    late Uri called;
    final api = ShopApi(
      baseUrlOverride: base,
      client: MockClient((req) async {
        called = req.url;
        return json(
          [productJson(id: 1), productJson(id: 2)],
          headers: {'x-wp-total': '12', 'x-wp-totalpages': '2'},
        );
      }),
    );

    final page = await api.fetchProducts(page: 2, categoryId: 12);

    expect(called.path, '/wp-json/wc/store/v1/products');
    expect(called.queryParameters['page'], '2');
    expect(called.queryParameters['category'], '12');
    expect(page.items.length, 2);
    expect(page.total, 12);
    expect(page.totalPages, 2);
  });

  test('erreur HTTP -> ApiException lisible', () async {
    final api = ShopApi(
      baseUrlOverride: base,
      client: MockClient((_) async => json({'message': 'Oups'}, status: 500)),
    );
    expect(
      api.fetchProducts(),
      throwsA(isA<ApiException>().having(
        (e) => e.message,
        'message',
        contains('erreur 500'),
      )),
    );
  });

  test('pas de réseau -> ApiException', () async {
    final api = ShopApi(
      baseUrlOverride: base,
      client: MockClient((_) async => throw http.ClientException('offline')),
    );
    expect(api.fetchProducts(), throwsA(isA<ApiException>()));
  });

  test('aucune clé secrète envoyée, Cart-Token conservé jusqu\'au checkout',
      () async {
    final requests = <http.Request>[];
    final api = ShopApi(
      baseUrlOverride: base,
      client: MockClient((req) async {
        requests.add(req);
        if (req.url.path.endsWith('/cart')) {
          return json({'items': []}, headers: {'cart-token': 'jeton-123'});
        }
        if (req.url.path.endsWith('/cart/add-item')) {
          return json({'items': []}, status: 201);
        }
        if (req.url.path.endsWith('/checkout')) {
          return json({'order_id': 77, 'status': 'processing'});
        }
        return json({}, status: 404);
      }),
    );

    final items = [
      CartItem(Product.fromJson(productJson(id: 5)), quantity: 2),
      CartItem(Product.fromJson(productJson(id: 6))),
    ];
    final orderId = await api.placeOrder(
      items,
      const Address(
        firstName: 'Marie',
        lastName: 'Dupont',
        address1: '1 rue de la Paix',
        city: 'Paris',
        postcode: '75002',
        email: 'marie@example.com',
        phone: '0600000000',
      ),
    );

    expect(orderId, 77);
    expect(
      requests.map((r) => '${r.method} ${r.url.path.split('/v1').last}'),
      ['GET /cart', 'POST /cart/add-item', 'POST /cart/add-item', 'POST /checkout'],
    );
    // Toutes les requêtes après la première renvoient le jeton.
    for (final r in requests.skip(1)) {
      expect(r.headers['Cart-Token'], 'jeton-123');
    }
    expect(jsonDecode(requests[1].body), {'id': 5, 'quantity': 2});
    final checkout = jsonDecode(requests.last.body) as Map;
    expect(checkout['payment_method'], 'cod');
    expect(checkout['billing_address']['postcode'], '75002');
    for (final r in requests) {
      expect(r.url.path, isNot(contains('/wc/v3')));
      expect(r.url.queryParameters.keys, isNot(contains('consumer_key')));
      expect(r.headers.keys.map((k) => k.toLowerCase()),
          isNot(contains('authorization')));
    }
  });
}
