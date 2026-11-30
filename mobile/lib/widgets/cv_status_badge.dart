import 'package:flutter/material.dart';
import '../config/theme.dart';

class CvStatusBadge extends StatelessWidget {
  final bool isConnected;
  final int cvCount;
  final bool hasDiscrepancy;

  const CvStatusBadge({
    super.key,
    required this.isConnected,
    required this.cvCount,
    this.hasDiscrepancy = false,
  });

  @override
  Widget build(BuildContext context) {
    final Color statusColor = !isConnected
        ? Colors.grey
        : hasDiscrepancy
            ? AppTheme.dangerRed
            : AppTheme.successGreen;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: statusColor.withOpacity(0.12),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: statusColor.withOpacity(0.4)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(
            isConnected ? Icons.videocam : Icons.videocam_off,
            size: 16,
            color: statusColor,
          ),
          const SizedBox(width: 6),
          Text(
            isConnected ? 'CV: $cvCount' : 'CV Offline',
            style: TextStyle(
              color: statusColor,
              fontWeight: FontWeight.w600,
              fontSize: 12,
            ),
          ),
          if (hasDiscrepancy) ...<Widget>[
            const SizedBox(width: 4),
            Icon(
              Icons.warning_amber_rounded,
              size: 16,
              color: statusColor,
            ),
          ],
        ],
      ),
    );
  }
}
