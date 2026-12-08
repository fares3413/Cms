import 'package:flutter/material.dart';

import '../models/product.dart';

/// Prix du produit ; prix d'origine barré quand il est en promotion.
class PriceTag extends StatelessWidget {
  const PriceTag(this.product, {super.key, this.style});

  final Product product;
  final TextStyle? style;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final base = style ?? theme.textTheme.titleMedium;
    final showRegular = product.onSale &&
        !product.isVariable &&
        product.regularPrice > product.price;

    return Wrap(
      spacing: 8,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Text(
          product.priceLabel,
          style: base?.copyWith(
            fontWeight: FontWeight.bold,
            color: product.onSale ? theme.colorScheme.error : null,
          ),
        ),
        if (showRegular)
          Text(
            product.regularPriceLabel,
            style: base?.copyWith(
              fontSize: (base.fontSize ?? 16) * 0.8,
              decoration: TextDecoration.lineThrough,
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
      ],
    );
  }
}
