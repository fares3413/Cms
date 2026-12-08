import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config.dart';
import '../models/content.dart';

/// Lecture des contenus Strapi (API REST publique, en lecture seule :
/// aucun jeton n'est nécessaire ni stocké dans l'app).
///
/// Strapi est un complément : si le CMS ne répond pas, les méthodes
/// renvoient un résultat vide et la boutique fonctionne normalement.
class CmsApi {
  CmsApi({http.Client? client, String? baseUrlOverride})
      : _client = client ?? http.Client(),
        _base = baseUrlOverride ?? cmsUrl;

  static final instance = CmsApi();

  final http.Client _client;
  final String _base;
  Future<Map<String, Fiche>>? _fiches;

  /// Toutes les fiches, indexées par SKU. Chargées une seule fois ;
  /// un échec n'est pas mis en cache, pour réessayer au prochain appel.
  Future<Map<String, Fiche>> fiches() {
    return _fiches ??= _loadFiches().then((value) {
      if (value.isEmpty) _fiches = null;
      return value;
    });
  }

  Future<Fiche?> fiche(String sku) async =>
      sku.isEmpty ? null : (await fiches())[sku];

  Future<Accueil?> accueil() async {
    final data = await _get('/api/accueil');
    if (data is! Map<String, dynamic>) return null;
    final accueil = Accueil.fromJson(data);
    return accueil.titre.isEmpty ? null : accueil;
  }

  Future<Map<String, Fiche>> _loadFiches() async {
    final data = await _get('/api/fiches?pagination[pageSize]=100');
    if (data is! List) return {};
    return {
      for (final item in data.whereType<Map<String, dynamic>>())
        if (item['sku'] is String) item['sku'] as String: Fiche.fromJson(item),
    };
  }

  /// Renvoie le champ `data` de la réponse, ou null en cas d'échec.
  Future<Object?> _get(String path) async {
    try {
      final res = await _client
          .get(Uri.parse('$_base$path'))
          .timeout(const Duration(seconds: 8));
      if (res.statusCode != 200) return null;
      final body = jsonDecode(utf8.decode(res.bodyBytes));
      return body is Map ? body['data'] : null;
    } on Exception {
      return null;
    }
  }
}
