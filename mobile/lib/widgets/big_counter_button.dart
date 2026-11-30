import 'package:flutter/material.dart';

/// Large tactile button widget for driver/conductor count operations
class BigCounterButton extends StatelessWidget {
  final String label;
  final String? subLabel;
  final IconData icon;
  final Color backgroundColor;
  final Color foregroundColor;
  final VoidCallback? onTap;
  final double height;

  const BigCounterButton({
    super.key,
    required this.label,
    this.subLabel,
    required this.icon,
    required this.backgroundColor,
    this.foregroundColor = Colors.white,
    this.onTap,
    this.height = 96.0,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: Ink(
        height: height,
        decoration: BoxDecoration(
          color: onTap != null ? backgroundColor : Colors.grey.shade400,
          borderRadius: BorderRadius.circular(18),
          boxShadow: <BoxShadow>[
            BoxShadow(
              color: backgroundColor.withOpacity(0.35),
              offset: const Offset(0, 6),
              blurRadius: 12,
            ),
          ],
        ),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(18),
          splashColor: Colors.white.withOpacity(0.2),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: <Widget>[
                Icon(
                  icon,
                  size: 40,
                  color: foregroundColor,
                ),
                const SizedBox(width: 14),
                Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      label,
                      style: TextStyle(
                        color: foregroundColor,
                        fontSize: 22,
                        fontWeight: FontWeight.bold,
                        letterSpacing: 0.5,
                      ),
                    ),
                    if (subLabel != null)
                      Text(
                        subLabel!,
                        style: TextStyle(
                          color: foregroundColor.withOpacity(0.85),
                          fontSize: 13,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
