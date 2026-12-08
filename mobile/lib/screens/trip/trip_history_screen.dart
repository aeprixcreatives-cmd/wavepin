import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../config/routes.dart';
import '../../config/theme.dart';
import '../../models/trip.dart';
import '../../providers/trip_provider.dart';
import '../../utils/formatters.dart';

/// Screen listing past transit trips and their synchronized state
class TripHistoryScreen extends ConsumerStatefulWidget {
  const TripHistoryScreen({super.key});

  @override
  ConsumerState<TripHistoryScreen> createState() => _TripHistoryScreenState();
}

class _TripHistoryScreenState extends ConsumerState<TripHistoryScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      ref.read(tripProvider.notifier).fetchTripHistory();
    });
  }

  @override
  Widget build(BuildContext context) {
    final TripState tripState = ref.watch(tripProvider);
    final List<Trip> trips = tripState.tripHistory;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Trip History'),
      ),
      body: trips.isEmpty
          ? Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: const <Widget>[
                  Icon(Icons.history_rounded, size: 64, color: AppTheme.neutralGray),
                  SizedBox(height: 12),
                  Text(
                    'No completed trips recorded yet.',
                    style: TextStyle(fontSize: 16, color: AppTheme.neutralGray),
                  ),
                ],
              ),
            )
          : RefreshIndicator(
              onRefresh: () async {
                await ref.read(tripProvider.notifier).fetchTripHistory();
              },
              child: ListView.builder(
                padding: const EdgeInsets.all(16.0),
                itemCount: trips.length,
                itemBuilder: (BuildContext context, int index) {
                  final Trip trip = trips[index];

                  final String shortId = trip.id.length >= 8 ? trip.id.substring(0, 8) : trip.id;
                  return Card(
                    child: InkWell(
                      borderRadius: BorderRadius.circular(12),
                      onTap: () => context.push(
                        AppRoutes.tripSummary,
                        extra: <String, dynamic>{'tripId': trip.id},
                      ),
                      child: Padding(
                        padding: const EdgeInsets.all(16.0),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: <Widget>[
                                Expanded(
                                  child: Text(
                                    trip.routeName ?? 'Trip #$shortId',
                                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                decoration: BoxDecoration(
                                  color: trip.isSynced ? AppTheme.successLight : AppTheme.warningLight,
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(
                                  trip.isSynced ? 'SYNCED' : 'PENDING SYNC',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.bold,
                                    color: trip.isSynced ? AppTheme.successGreen : AppTheme.warningOrange,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Text(
                            Formatters.formatDateTime(trip.startTime),
                            style: const TextStyle(fontSize: 13, color: AppTheme.neutralGray),
                          ),
                          const Divider(height: 20),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: <Widget>[
                              Text('Total Boarded: ${trip.totalBoarded}'),
                                Text(
                                  Formatters.formatCurrency(trip.actualRevenue),
                                  style: const TextStyle(fontWeight: FontWeight.bold, color: AppTheme.primaryBlue),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
    );
  }
}
