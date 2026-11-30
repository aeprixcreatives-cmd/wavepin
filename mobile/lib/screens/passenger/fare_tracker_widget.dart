import 'package:flutter/material.dart';
import '../../config/constants.dart';
import '../../config/theme.dart';
import '../../utils/formatters.dart';

/// Quick fare collection panel for conductors to mark regular or discounted fare
class FareTrackerWidget extends StatelessWidget {
  final double estimatedRevenue;
  final double actualRevenue;
  final void Function(double fare)? onQuickCollect;

  const FareTrackerWidget({
    super.key,
    required this.estimatedRevenue,
    required this.actualRevenue,
    this.onQuickCollect,
  });

  @override
  Widget build(BuildContext context) {
    const double regularFare = AppConstants.defaultBaseFare;
    final double discountFare = regularFare * (1.0 - AppConstants.defaultDiscountPercent);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.borderGray),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          const Text(
            'FARE COLLECTION SUMMARY',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.bold,
              letterSpacing: 0.8,
              color: AppTheme.neutralGray,
            ),
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: <Widget>[
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  const Text('Expected Revenue', style: TextStyle(fontSize: 12, color: AppTheme.neutralGray)),
                  Text(
                    Formatters.formatCurrency(estimatedRevenue),
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppTheme.surfaceDark),
                  ),
                ],
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: <Widget>[
                  const Text('Collected Cash', style: TextStyle(fontSize: 12, color: AppTheme.neutralGray)),
                  Text(
                    Formatters.formatCurrency(actualRevenue),
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppTheme.successGreen),
                  ),
                ],
              ),
            ],
          ),
          const Divider(height: 24),
          const Text(
            'Quick Collect Fare:',
            style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 8),
          Row(
            children: <Widget>[
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: onQuickCollect != null ? () => onQuickCollect!(regularFare) : null,
                  style: ElevatedButton.styleFrom(
                    minimumSize: const Size(0, 48),
                    backgroundColor: AppTheme.primaryBlue,
                  ),
                  icon: const Icon(Icons.payments_outlined, size: 18),
                  label: Text('Regular ₱${regularFare.toStringAsFixed(0)}'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: onQuickCollect != null ? () => onQuickCollect!(discountFare) : null,
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(0, 48),
                  ),
                  icon: const Icon(Icons.school_outlined, size: 18),
                  label: Text('Discount ₱${discountFare.toStringAsFixed(0)}'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
