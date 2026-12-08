import 'dart:math' as math;

import 'package:flutter/material.dart';

/// Intensité de 1 à 5, dessinée en grains de café : pleins jusqu'au niveau,
/// simplement cernés au-delà.
class IntensityScale extends StatelessWidget {
  const IntensityScale(this.level, {super.key, this.size = 18});

  final int level;
  final double size;

  @override
  Widget build(BuildContext context) {
    final color = Theme.of(context).colorScheme.onSurface;
    return Semantics(
      label: 'Intensité $level sur 5',
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var i = 1; i <= 5; i++)
            Padding(
              padding: EdgeInsets.only(right: i == 5 ? 0 : size * 0.3),
              child: CustomPaint(
                size: Size(size * 0.72, size),
                painter: _BeanPainter(filled: i <= level, color: color),
              ),
            ),
        ],
      ),
    );
  }
}

class _BeanPainter extends CustomPainter {
  const _BeanPainter({required this.filled, required this.color});

  final bool filled;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.translate(size.width / 2, size.height / 2);
    canvas.rotate(math.pi / 9);
    final bean = Rect.fromCenter(
      center: Offset.zero,
      width: size.width,
      height: size.height,
    );
    final stroke = size.width * 0.12;
    canvas.drawOval(
      bean.deflate(stroke / 2),
      Paint()
        ..color = color
        ..style = filled ? PaintingStyle.fill : PaintingStyle.stroke
        ..strokeWidth = stroke,
    );
    // La fente du grain, en S.
    final h = size.height * 0.36;
    final w = size.width * 0.16;
    final slit = Path()
      ..moveTo(0, -h)
      ..cubicTo(w, -h / 2, -w, h / 2, 0, h);
    canvas.drawPath(
      slit,
      Paint()
        ..color = filled ? _contrast(color) : color
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeWidth = stroke,
    );
    canvas.restore();
  }

  Color _contrast(Color c) =>
      c.computeLuminance() > 0.5 ? const Color(0xFF1C1613) : Colors.white;

  @override
  bool shouldRepaint(_BeanPainter old) =>
      old.filled != filled || old.color != color;
}
