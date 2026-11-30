import 'package:flutter/material.dart';
import '../config/theme.dart';

/// Chip showing paid or unpaid status with optional toggle callback
class FareChip extends StatelessWidget {
  final bool isPaid;
  final double amount;
  final VoidCallback? onTap;

  const FareChip({
    super.key,
    required this.isPaid,
    required this.amount,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final Color color = isPaid ? AppTheme.successGreen : AppTheme.dangerRed;
    final String label = isPaid ? 'PAID ₱${amount.toStringAsFixed(0)}' : 'UNPAID ₱${amount.toStringAsFixed(0)}';

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: color.withOpacity(0.12),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: color, width: 1.2),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Icon(
              isPaid ? Icons.check_circle : Icons.pending,
              size: 14,
              color: color,
            ),
            const SizedBox(width: 4),
            Text(
              label,
              style: TextStyle(
                color: color,
                fontSize: 12,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
