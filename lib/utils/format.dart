import 'dart:math';

const _entities = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&apos;': "'",
  '&nbsp;': ' ',
  '&euro;': '€',
  '&rsquo;': '’',
  '&lsquo;': '‘',
  '&rdquo;': '”',
  '&ldquo;': '“',
  '&laquo;': '«',
  '&raquo;': '»',
  '&hellip;': '…',
  '&ndash;': '–',
  '&mdash;': '—',
};

/// Remplace les entités HTML courantes (&amp;, &rsquo;, &#8211;, &#x2019;…).
/// WooCommerce encode parfois deux fois (« &amp;rsquo; ») : on recommence
/// tant que le texte change, au plus trois fois.
String decodeEntities(String s) {
  var out = s;
  for (var pass = 0; pass < 3; pass++) {
    var next = out.replaceAllMapped(RegExp(r'&#(x?)([0-9a-fA-F]+);'), (m) {
      final code = int.tryParse(m[2]!, radix: m[1]!.isEmpty ? 10 : 16);
      return code == null ? m[0]! : String.fromCharCode(code);
    });
    _entities.forEach((k, v) => next = next.replaceAll(k, v));
    if (next == out) break;
    out = next;
  }
  return out;
}

/// Supprime les balises HTML et décode les entités.
String stripHtml(String? s) {
  if (s == null || s.isEmpty) return '';
  final noTags = s
      .replaceAll(RegExp(r'<br\s*/?>|</p>', caseSensitive: false), '\n')
      .replaceAll(RegExp(r'<[^>]*>'), '');
  return decodeEntities(noTags)
      .replaceAll(RegExp(r'[ \t]+'), ' ')
      .replaceAll(RegExp(r'\n\s*\n+'), '\n\n')
      .trim();
}

/// Convertit un prix de la Store API ("1999" + minorUnit 2) en euros (19.99).
double parseMinorAmount(Object? value, int minorUnit) {
  final cents = int.tryParse('${value ?? ''}') ?? 0;
  return cents / pow(10, minorUnit);
}

/// 19.99 -> "19,99 €"
String formatEuros(double amount) =>
    '${amount.toStringAsFixed(2).replaceAll('.', ',')} €';
