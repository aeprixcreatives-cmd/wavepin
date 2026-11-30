import 'package:flutter/material.dart';
import '../config/theme.dart';

/// Big circular or card display indicating the current live passenger count
class OnboardDisplay extends StatelessWidget {
  final int currentCount;
  final int capacity;
  final bool hasDiscrepancy;

  const OnboardDisplay({
    super.key,
    required this.currentCount,
    this.capacity = 20,
    this.hasDiscrepancy = false,
  });

  Color _getStatusColor() {
    if (hasDiscrepancy) return AppTheme.warningOrange;
    if (currentCount > capacity) return AppTheme.dangerRed;
    if (currentCount >= (capacity * 0.85).toInt()) return AppTheme.accentAmber;
    return AppTheme.primaryBlue;
  }

  @override
  Widget build(BuildContext context) {
    final Color statusColor = _getStatusColor();
    final double fillPercent = (currentCount / capacity).clamp(0.0, 1.0);

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(vertical: 24, horizontal: 20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: statusColor.withOpacity(0.4),
          width: 2.5,
        ),
        boxShadow: <BoxShadow>[
          BoxShadow(
            color: statusColor.withOpacity(0.12),
            offset: const Offset(0, 8),
            blurRadius: 18,
          ),
        ],
      ),
      child: Column(
        children: <Widget>[
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: <Widget>[
              Icon(Icons.people_alt_rounded, color: statusColor, size: 28),
              const SizedBox(width: 8),
              const Text(
                'PASSENGERS ONBOARD',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.1,
                  color: AppTheme.neutralGray,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: <Widget>[
              Text(
                '$currentCount',
                style: TextStyle(
                  fontSize: 72,
                  fontWeight: FontWeight.w900,
                  color: statusColor,
                  height: 1.0,
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '/ $capacity',
                style: const TextStyle(
                  fontSize: 26,
                  fontWeight: FontWeight.bold,
                  color: AppTheme.neutralGray,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: LinearProgressIndicator(
              value: fillPercent,
              minHeight: 10,
              backgroundColor: AppTheme.lightGray,
              valueColor: AlwaysStoppedAnimation<Color>(statusColor),
            ),
          ),
          const SizedBox(height: 8),
          Text(
            currentCount > capacity
                ? 'OVER CAPACITY'
                : '${capacity - currentCount} seats remaining',
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: currentCount > capacity ? AppTheme.dangerRed : AppTheme.neutralGray,
            ),
          ),
        ],
      ),
    );
  }
}
