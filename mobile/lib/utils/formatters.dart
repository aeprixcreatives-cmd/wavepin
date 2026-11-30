import 'package:intl/intl.dart';

/// Formatting utilities for currency, dates, and times
class Formatters {
  Formatters._();

  static final NumberFormat _currencyFormatter = NumberFormat.currency(
    locale: 'en_PH',
    symbol: '₱',
    decimalDigits: 2,
  );

  static final DateFormat _timeFormatter = DateFormat('hh:mm a');
  static final DateFormat _dateFormatter = DateFormat('MMM dd, yyyy');
  static final DateFormat _dateTimeFormatter = DateFormat('MMM dd, yyyy hh:mm a');

  /// Format Philippine Peso currency
  static String formatCurrency(double amount) {
    return _currencyFormatter.format(amount);
  }

  /// Format time of day (e.g., 08:30 AM)
  static String formatTime(DateTime dateTime) {
    return _timeFormatter.format(dateTime.toLocal());
  }

  /// Format calendar date (e.g., Nov 24, 2026)
  static String formatDate(DateTime dateTime) {
    return _dateFormatter.format(dateTime.toLocal());
  }

  /// Format full date and time
  static String formatDateTime(DateTime dateTime) {
    return _dateTimeFormatter.format(dateTime.toLocal());
  }

  /// Format duration into readable string (e.g. 1h 25m or 45m)
  static String formatDuration(Duration duration) {
    final int hours = duration.inHours;
    final int minutes = duration.inMinutes.remainder(60);

    if (hours > 0) {
      return '${hours}h ${minutes}m';
    }
    return '${minutes}m';
  }
}
