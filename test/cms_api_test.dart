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
              {'sku': 'HV-JKT-001', 'matiere': 'Fausse fourrure', 'chaleur': 9},
              {'sku': 'HV-BTM-001', 'fabrication': 'Oslo'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }),
    );

    final veste = await cms.fiche('HV-JKT-001');
    expect(veste?.matiere, 'Fausse fourrure');
    expect(veste?.chaleur, 5); // borné à l'échelle 1–5
    expect((await cms.fiche('HV-BTM-001'))?.chaleur, isNull);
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
