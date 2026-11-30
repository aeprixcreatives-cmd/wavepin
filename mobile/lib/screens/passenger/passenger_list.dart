import 'package:flutter/material.dart';
import '../../config/theme.dart';
import '../../models/passenger_event.dart';
import '../../utils/formatters.dart';
import '../../widgets/fare_chip.dart';

/// ListView displaying real-time list of boarded passengers and their fare payment status
class PassengerList extends StatelessWidget {
  final List<PassengerEvent> events;
  final void Function(PassengerEvent event)? onToggleFare;

  const PassengerList({
    super.key,
    required this.events,
    this.onToggleFare,
  });

  @override
  Widget build(BuildContext context) {
    final List<PassengerEvent> boardEvents =
        events.where((PassengerEvent e) => e.eventType == EventType.board).toList();

    if (boardEvents.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(24),
        alignment: Alignment.center,
        child: const Column(
          children: <Widget>[
            Icon(Icons.directions_bus_filled_outlined, size: 48, color: AppTheme.neutralGray),
            SizedBox(height: 8),
            Text(
              'No passengers recorded yet on this trip.',
              style: TextStyle(color: AppTheme.neutralGray, fontSize: 14),
            ),
          ],
        ),
      );
    }

    return ListView.separated(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: boardEvents.length,
      separatorBuilder: (_, __) => const Divider(height: 1),
      itemBuilder: (BuildContext context, int index) {
        final PassengerEvent event = boardEvents[index];

        return ListTile(
          contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          leading: CircleAvatar(
            backgroundColor: AppTheme.primaryBlue.withOpacity(0.12),
            foregroundColor: AppTheme.primaryBlue,
            child: Text('#${event.passengerIndex ?? (index + 1)}'),
          ),
          title: Text(
            'Passenger #${event.passengerIndex ?? (index + 1)}',
            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
          ),
          subtitle: Text(
            'Boarded at ${Formatters.formatTime(event.timestamp)} • ${event.source.name.toUpperCase()}',
            style: const TextStyle(fontSize: 12, color: AppTheme.neutralGray),
          ),
          trailing: FareChip(
            isPaid: event.isPaid,
            amount: event.fareAmount,
            onTap: onToggleFare != null ? () => onToggleFare!(event) : null,
          ),
        );
      },
    );
  }
}
