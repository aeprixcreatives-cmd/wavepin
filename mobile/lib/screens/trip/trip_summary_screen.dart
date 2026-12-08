import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../config/routes.dart';
import '../../config/theme.dart';
import '../../models/trip.dart';
import '../../providers/passenger_provider.dart';
import '../../providers/trip_provider.dart';
import '../../utils/formatters.dart';

/// End-of-trip summary screen showing comparison between manual and CV results
class TripSummaryScreen extends ConsumerWidget {
  final String? tripId;

  const TripSummaryScreen({super.key, this.tripId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final PassengerState passengerState = ref.watch(passengerProvider);
    final TripState tripState = ref.watch(tripProvider);

    Trip? trip;
    if (tripId != null && tripId!.isNotEmpty) {
      for (final Trip t in tripState.tripHistory) {
        if (t.id == tripId) {
          trip = t;
          break;
        }
      }
      if (trip == null && tripState.activeTrip?.id == tripId) {
        trip = tripState.activeTrip;
      }
    }
    trip ??= tripState.tripHistory.isNotEmpty ? tripState.tripHistory.first : null;

    final bool matchesPassengerState =
        trip == null || passengerState.totalBoarded > 0 || passengerState.actualRevenue > 0;
    final int manualBoarded =
        (trip != null && trip.totalBoarded > 0) ? trip.totalBoarded : passengerState.totalBoarded;
    final int cvBoarded =
        (trip != null && trip.cvBoarded > 0) ? trip.cvBoarded : passengerState.cvBoarded;
    final double estRevenue = (trip != null && trip.estimatedRevenue > 0)
        ? trip.estimatedRevenue
        : (matchesPassengerState ? passengerState.estimatedRevenue : 0.0);
    final double actRevenue = (trip != null && trip.actualRevenue > 0)
        ? trip.actualRevenue
        : (matchesPassengerState ? passengerState.actualRevenue : 0.0);
    final int difference = (manualBoarded - cvBoarded).abs();
    final bool isConsistent = difference <= 2;

    return Scaffold(
      appBar: AppBar(
        title: Text(trip?.routeName ?? 'Trip Summary'),
        automaticallyImplyLeading: false,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            // Status Banner
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: isConsistent ? AppTheme.successLight : AppTheme.warningLight,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                  color: isConsistent ? AppTheme.successGreen : AppTheme.warningOrange,
                  width: 1.5,
                ),
              ),
              child: Column(
                children: <Widget>[
                  Icon(
                    isConsistent ? Icons.verified_rounded : Icons.warning_amber_rounded,
                    color: isConsistent ? AppTheme.successGreen : AppTheme.warningOrange,
                    size: 48,
                  ),
                  const SizedBox(height: 10),
                  Text(
                    isConsistent ? 'Trip Verified by Computer Vision' : 'Discrepancy Logged for Review',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: isConsistent ? AppTheme.successGreen : AppTheme.warningOrange,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    isConsistent
                        ? 'Manual count closely matched YOLOv8 vision validation.'
                        : 'Discrepancy of $difference passenger(s) flagged for operator verification.',
                    textAlign: TextAlign.center,
                    style: const TextStyle(fontSize: 13, color: AppTheme.surfaceDark),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Comparison Table Card
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    const Text(
                      'PASSENGER COUNT AUDIT',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                        color: AppTheme.neutralGray,
                        letterSpacing: 0.8,
                      ),
                    ),
                    const Divider(height: 20),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: <Widget>[
                        const Text('Manual Conductor Count:', style: TextStyle(fontSize: 15)),
                        Text('$manualBoarded passengers', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: <Widget>[
                        const Text('Computer Vision Count:', style: TextStyle(fontSize: 15)),
                        Text('$cvBoarded passengers', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: <Widget>[
                        const Text('Variance / Delta:', style: TextStyle(fontSize: 15)),
                        Text(
                          '$difference',
                          style: TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 15,
                            color: isConsistent ? AppTheme.successGreen : AppTheme.dangerRed,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),

            // Revenue Breakdown
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    const Text(
                      'FINANCIAL SUMMARY',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                        color: AppTheme.neutralGray,
                        letterSpacing: 0.8,
                      ),
                    ),
                    const Divider(height: 20),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: <Widget>[
                        const Text('Estimated Fare Revenue:', style: TextStyle(fontSize: 15)),
                        Text(
                          Formatters.formatCurrency(estRevenue),
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: <Widget>[
                        const Text('Collected Cash Fares:', style: TextStyle(fontSize: 15)),
                        Text(
                          Formatters.formatCurrency(actRevenue),
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 16,
                            color: AppTheme.successGreen,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 32),

            // Finish button
            ElevatedButton(
              onPressed: () {
                ref.read(passengerProvider.notifier).resetForTrip(null);
                context.go(AppRoutes.home);
              },
              child: const Text('COMPLETE & RETURN TO HOME'),
            ),
          ],
        ),
      ),
    );
  }
}
