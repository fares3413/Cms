import 'dart:convert';

import 'package:boutique_app/services/cms_api.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

void main() {
  test('lit les fiches par SKU, sans jeton, et les met en cache', () async {
    var calls = 0;
    final cms = CmsApi(
      baseUrlOverride: 'https://cms.test',
      client: MockClient((req) async {
        calls++;
        expect(req.url.path, '/api/fiches');
        expect(req.headers.keys.map((k) => k.toLowerCase()),
            isNot(contains('authorization')));
        return http.Response(
          jsonEncode({
            'data': [
              {'sku': 'CAF-ETH', 'notes': 'Jasmin', 'intensite': 9},
              {'sku': 'ACC-MUG', 'origine': 'Inox'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }),
    );

    final eth = await cms.fiche('CAF-ETH');
    expect(eth?.notes, 'Jasmin');
    expect(eth?.intensite, 5); // borné à l'échelle 1–5
    expect((await cms.fiche('ACC-MUG'))?.intensite, isNull);
    expect(await cms.fiche('INCONNU'), isNull);
    expect(calls, 1);
  });

  test('Strapi injoignable : résultats vides, pas d\'exception', () async {
    final cms = CmsApi(
      baseUrlOverride: 'https://cms.test',
      client: MockClient((_) async => throw http.ClientException('offline')),
    );
    expect(await cms.fiches(), isEmpty);
    expect(await cms.accueil(), isNull);
  });
}
