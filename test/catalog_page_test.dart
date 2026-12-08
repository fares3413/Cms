import 'dart:convert';

import 'package:boutique_app/screens/catalog_page.dart';
import 'package:boutique_app/services/cms_api.dart';
import 'package:boutique_app/services/shop_api.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

import 'fixtures.dart';

const _json = {'content-type': 'application/json; charset=utf-8'};

ShopApi _shop() => ShopApi(
      baseUrlOverride: 'https://boutique.test',
      client: MockClient((req) async {
        if (req.url.path.endsWith('/categories')) {
          return http.Response(
            jsonEncode([
              {'id': 12, 'name': 'Vêtements', 'count': 2},
            ]),
            200,
            headers: _json,
          );
        }
        return http.Response(
          jsonEncode([
            {
              ...productJson(
                  id: 1, name: 'Casquette', price: '1500', regular: '2000'),
              'sku': 'CAS-01',
            },
            productJson(
              id: 2,
              name: 'Sac',
              onSale: false,
              inStock: false,
              price: '3000',
              regular: '3000',
            ),
          ]),
          200,
          headers: {..._json, 'x-wp-totalpages': '1'},
        );
      }),
    );

/// Strapi éteint : toutes les requêtes échouent.
CmsApi _cmsOffline() => CmsApi(
      baseUrlOverride: 'https://cms.test',
      client: MockClient((_) async => http.Response('', 404)),
    );

void main() {
  testWidgets('affiche les produits, la promo et la rupture de stock',
      (tester) async {
    await tester.pumpWidget(
      MaterialApp(home: CatalogPage(api: _shop(), cms: _cmsOffline())),
    );
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    await tester.pumpAndSettle();

    expect(find.text('Casquette'), findsOneWidget);
    expect(find.text('15,00 €'), findsOneWidget);
    expect(find.text('20,00 €'), findsOneWidget); // prix barré
    expect(find.text('Promo'), findsOneWidget);
    expect(find.text('Rupture de stock'), findsOneWidget);
    expect(find.text('Vêtements'), findsOneWidget);
  });

  testWidgets('contenus Strapi : bandeau, produit vedette et notes',
      (tester) async {
    final cms = CmsApi(
      baseUrlOverride: 'https://cms.test',
      client: MockClient((req) async {
        final data = req.url.path.endsWith('/accueil')
            ? {
                'titre': 'Collection du moment',
                'texte': 'Nouvelles pièces cette semaine.',
                'skuVedette': 'CAS-01',
              }
            : [
                {'sku': 'CAS-01', 'matiere': 'Coton bio, visière courbe'},
              ];
        return http.Response(jsonEncode({'data': data}), 200, headers: _json);
      }),
    );

    await tester.pumpWidget(
      MaterialApp(home: CatalogPage(api: _shop(), cms: cms)),
    );
    await tester.pumpAndSettle();

    expect(find.text('Collection du moment'), findsOneWidget);
    expect(find.text('Découvrir Casquette'), findsOneWidget);
    expect(find.text('Coton bio, visière courbe'), findsOneWidget);
  });

  testWidgets('sans réseau : message d\'erreur et bouton Réessayer',
      (tester) async {
    final api = ShopApi(
      baseUrlOverride: 'https://boutique.test',
      client: MockClient((_) async => throw http.ClientException('offline')),
    );

    await tester.pumpWidget(
      MaterialApp(home: CatalogPage(api: api, cms: _cmsOffline())),
    );
    await tester.pumpAndSettle();

    expect(find.textContaining('Impossible de joindre'), findsOneWidget);
    expect(find.text('Réessayer'), findsOneWidget);
  });
}
