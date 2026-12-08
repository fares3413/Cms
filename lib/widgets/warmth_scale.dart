import 'package:flutter/material.dart';

/// Indice de chaleur de 1 à 5, en barres de hauteur croissante : pleines
/// jusqu'au niveau, simplement esquissées au-delà.
class WarmthScale extends StatelessWidget {
  const WarmthScale(this.level, {super.key, this.size = 18});

  final int level;
  final double size;

  @override
  Widget build(BuildContext context) {
    final color = Theme.of(context).colorScheme.onSurface;
    return Semantics(
      label: 'Chaleur $level sur 5',
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          for (var i = 1; i <= 5; i++)
            Padding(
              padding: EdgeInsets.only(right: i == 5 ? 0 : size * 0.25),
              child: Container(
                width: size * 0.4,
                height: size * (0.4 + 0.15 * i),
                decoration: BoxDecoration(
                  color: i <= level ? color : null,
                  border: Border.all(color: color, width: 1.2),
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
