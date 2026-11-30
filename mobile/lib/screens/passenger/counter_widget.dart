import 'package:flutter/material.dart';
import '../../config/theme.dart';
import '../../widgets/big_counter_button.dart';

/// Passenger counting widget featuring extra-large +1 Board / -1 Alight buttons
class CounterWidget extends StatelessWidget {
  final VoidCallback onBoard;
  final VoidCallback onAlight;
  final bool canAlight;

  const CounterWidget({
    super.key,
    required this.onBoard,
    required this.onAlight,
    this.canAlight = true,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: <Widget>[
        // Board Button (Primary Green)
        BigCounterButton(
          label: '+1 PASSENGER BOARD',
          subLabel: 'Tap when passenger enters vehicle',
          icon: Icons.person_add_alt_1_rounded,
          backgroundColor: AppTheme.successGreen,
          onTap: onBoard,
          height: 100,
        ),
        const SizedBox(height: 16),
        // Alight Button (Amber/Red)
        BigCounterButton(
          label: '-1 PASSENGER ALIGHT',
          subLabel: 'Tap when passenger steps out',
          icon: Icons.person_remove_rounded,
          backgroundColor: canAlight ? AppTheme.warningOrange : Colors.grey.shade400,
          onTap: canAlight ? onAlight : null,
          height: 84,
        ),
      ],
    );
  }
}
