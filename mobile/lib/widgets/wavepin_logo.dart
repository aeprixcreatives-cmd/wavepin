import 'package:flutter/material.dart';

/// Custom-painted Wavepin Hybrid (B + C) Emerald app badge.
/// Renders the rounded dark squircle with the 60-degree W and Emerald pin aperture.
class WavepinBadge extends StatelessWidget {
  final double size;

  const WavepinBadge({super.key, this.size = 72});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(
        painter: _WavepinBadgePainter(),
      ),
    );
  }
}

class _WavepinBadgePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final double scale = size.width / 88.0;
    canvas.save();
    canvas.scale(scale, scale);

    // Squircle container
    final RRect badgeRect = RRect.fromRectAndRadius(
      const Rect.fromLTWH(2, 2, 84, 84),
      const Radius.circular(20),
    );
    canvas.drawRRect(badgeRect, Paint()..color = const Color(0xFF09090B));
    canvas.drawRRect(
      badgeRect,
      Paint()
        ..color = const Color(0xFF27272A)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.0,
    );

    // Transform into 120x84 mark coordinate space
    canvas.translate(10.04, 19.6);
    canvas.scale(0.566, 0.566);

    final Paint whitePaint = Paint()..color = Colors.white;
    final Paint emeraldPaint = Paint()..color = const Color(0xFF10B981);

    // Piece 3 (Top-left)
    final Path p3 = Path()
      ..moveTo(10.55, 10)
      ..lineTo(31.55, 10)
      ..lineTo(43.47, 30.64)
      ..lineTo(32.97, 48.83)
      ..close();
    canvas.drawPath(p3, whitePaint);

    // Piece 2 (Center-left)
    final Path p2 = Path()
      ..moveTo(60, 10)
      ..lineTo(72.23, 31.17)
      ..lineTo(47.5, 74)
      ..lineTo(35.27, 52.83)
      ..close();
    canvas.drawPath(p2, whitePaint);

    // Piece 0 (Pin-aperture diamond in Emerald)
    final Path p0 = Path()
      ..fillType = PathFillType.evenOdd
      ..moveTo(74.53, 35.17)
      ..lineTo(84.73, 52.83)
      ..lineTo(72.5, 74)
      ..lineTo(62.31, 56.35)
      ..close()
      ..addOval(Rect.fromCircle(center: const Offset(73.52, 52.8), radius: 5.0));
    canvas.drawPath(p0, emeraldPaint);

    // Piece 1 (Top-right)
    final Path p1 = Path()
      ..moveTo(88.45, 10)
      ..lineTo(109.45, 10)
      ..lineTo(87.03, 48.83)
      ..lineTo(76.53, 30.64)
      ..close();
    canvas.drawPath(p1, whitePaint);

    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
