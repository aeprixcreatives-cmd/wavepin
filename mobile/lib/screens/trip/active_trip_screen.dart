import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import '../../config/routes.dart';
import '../../config/theme.dart';
import '../../models/passenger_event.dart';
import '../../models/trip.dart';
import '../../providers/auth_provider.dart';
import '../../providers/gps_provider.dart';
import '../../providers/passenger_provider.dart';
import '../../providers/trip_provider.dart';
import '../../providers/socket_provider.dart';
import '../../utils/formatters.dart';
import '../../widgets/cv_status_badge.dart';
import '../../widgets/onboard_display.dart';
import '../../widgets/sync_indicator.dart';
import '../../widgets/trip_stat_card.dart';
import '../passenger/counter_widget.dart';
import '../passenger/fare_tracker_widget.dart';
import '../passenger/passenger_list.dart';

/// ★ MAIN COUNTING INTERFACE
/// Features high-contrast, extra-large touch buttons for bumpy rides,
/// live onboard passenger count, CV module status, and fare collection
class ActiveTripScreen extends ConsumerStatefulWidget {
  const ActiveTripScreen({super.key});

  @override
  ConsumerState<ActiveTripScreen> createState() => _ActiveTripScreenState();
}

class _ActiveTripScreenState extends ConsumerState<ActiveTripScreen> {
  int _selectedTabIndex = 0;
  StreamSubscription<Position>? _gpsSubscription;
  StreamSubscription<Map<String, dynamic>>? _passengerSub;
  StreamSubscription<Map<String, dynamic>>? _discrepancySub;
  StreamSubscription<Map<String, dynamic>>? _heartbeatSub;
  String _gpsStatus = 'GPS: Initializing...';
  bool _cvConnected = false;
  int _vehicleCapacity = 20;
  String? _subscribedTripId;
  String? _subscribedVehicleId;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _initTripTelemetry());
  }

  Future<void> _sendGpsUpdate(Trip activeTrip, Position pos) async {
    if (mounted) {
      setState(() {
        _gpsStatus = 'GPS: ${pos.latitude.toStringAsFixed(4)}, ${pos.longitude.toStringAsFixed(4)}';
      });
    }
    await ref.read(syncServiceProvider).queueRequest(
      endpoint: '/gps/update',
      method: 'POST',
      payload: <String, dynamic>{
        'vehicleId': activeTrip.vehicleId,
        'tripId': activeTrip.id,
        'latitude': pos.latitude,
        'longitude': pos.longitude,
        'speed': pos.speed,
        'heading': pos.heading,
        'timestamp': DateTime.now().toUtc().toIso8601String(),
      },
    );
  }

  Future<void> _initTripTelemetry() async {
    final Trip? activeTrip = ref.read(tripProvider).activeTrip;
    if (activeTrip == null) return;

    await ref.read(passengerProvider.notifier).resetForTrip(activeTrip);

    final localDb = ref.read(localDbServiceProvider);
    final cachedVehicle = await localDb.getVehicle(activeTrip.vehicleId);
    if (cachedVehicle != null && mounted) {
      setState(() => _vehicleCapacity = cachedVehicle.capacity);
    }

    final String? token = ref.read(authProvider).token;
    final socketService = ref.read(socketServiceProvider);
    _subscribedTripId = activeTrip.id;
    _subscribedVehicleId = activeTrip.vehicleId;
    socketService.connect(authToken: token);
    socketService.subscribeToTrip(activeTrip.id);
    socketService.subscribeToVehicle(activeTrip.vehicleId);

    _passengerSub = socketService.passengerUpdates.listen((Map<String, dynamic> data) {
      if (data['tripId'] == activeTrip.id || data['vehicleId'] == activeTrip.vehicleId) {
        if ((data['source'] as String? ?? '').toUpperCase() == 'COMPUTER_VISION' && mounted) {
          setState(() => _cvConnected = true);
        }
        ref.read(passengerProvider.notifier).applySocketPassengerUpdate(data);
      }
    });

    _discrepancySub = socketService.discrepancyAlerts.listen((Map<String, dynamic> data) {
      if (data['tripId'] == activeTrip.id || data['vehicleId'] == activeTrip.vehicleId) {
        ref.read(passengerProvider.notifier).applyDiscrepancyAlert(data);
      }
    });

    _heartbeatSub = socketService.cvHeartbeats.listen((Map<String, dynamic> data) {
      if (data['vehicleId'] == activeTrip.vehicleId && mounted) {
        final String status = (data['status'] as String? ?? 'ONLINE').toUpperCase();
        setState(() => _cvConnected = status != 'OFFLINE');
      }
    });

    final gpsService = ref.read(gpsServiceProvider);
    final bool hasAccess = await gpsService.startTracking();
    if (!hasAccess) {
      if (mounted) {
        setState(() => _gpsStatus = 'GPS: Permission denied or disabled');
      }
      return;
    }

    final Position? initialPos = await gpsService.getCurrentPosition();
    if (initialPos != null) {
      await _sendGpsUpdate(activeTrip, initialPos);
    }

    _gpsSubscription = gpsService.positionStream.listen((Position pos) {
      _sendGpsUpdate(activeTrip, pos);
    });
  }

  @override
  void dispose() {
    _gpsSubscription?.cancel();
    _passengerSub?.cancel();
    _discrepancySub?.cancel();
    _heartbeatSub?.cancel();
    if (_subscribedTripId != null) {
      ref.read(socketServiceProvider).unsubscribeFromTrip(_subscribedTripId!);
    }
    if (_subscribedVehicleId != null) {
      ref.read(socketServiceProvider).unsubscribeFromVehicle(_subscribedVehicleId!);
    }
    super.dispose();
  }

  Future<void> _confirmEndTrip(Trip activeTrip) async {
    final bool? shouldEnd = await showDialog<bool>(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          title: const Text('End Current Trip?'),
          content: const Text(
            'This will complete the active route, finalize passenger counts, and generate the end-of-trip revenue summary.',
          ),
          actions: <Widget>[
            TextButton(
              onPressed: () => Navigator.of(context).pop(false),
              child: const Text('CANCEL'),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: AppTheme.dangerRed),
              onPressed: () => Navigator.of(context).pop(true),
              child: const Text('END TRIP'),
            ),
          ],
        );
      },
    );

    if (shouldEnd == true && mounted) {
      final String tripId = activeTrip.id;
      await ref.read(tripProvider.notifier).endTrip();
      if (mounted) {
        context.go(AppRoutes.tripSummary, extra: <String, dynamic>{'tripId': tripId});
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final TripState tripState = ref.watch(tripProvider);
    final PassengerState passengerState = ref.watch(passengerProvider);
    final Trip? activeTrip = tripState.activeTrip;

    if (activeTrip == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('No Active Trip')),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: <Widget>[
              const Text('No trip is currently active.'),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => context.go(AppRoutes.startTrip),
                child: const Text('Start a Trip'),
              ),
            ],
          ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Column(
          children: <Widget>[
            Text(activeTrip.routeName ?? 'Trip in Progress', style: const TextStyle(fontSize: 17)),
            Text(
              'Started ${Formatters.formatTime(activeTrip.startTime)}',
              style: const TextStyle(fontSize: 11, color: Colors.white70),
            ),
          ],
        ),
        actions: <Widget>[
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 4.0),
            child: SyncIndicator(),
          ),
          IconButton(
            icon: const Icon(Icons.stop_circle_outlined, color: Colors.white),
            tooltip: 'End Trip',
            onPressed: () => _confirmEndTrip(activeTrip),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 12.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            // CV Module Connection and GPS Status Bar
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: <Widget>[
                CvStatusBadge(
                  isConnected: _cvConnected,
                  cvCount: passengerState.cvBoarded - passengerState.cvAlighted,
                  hasDiscrepancy: passengerState.hasDiscrepancy,
                ),
                Text(
                  _gpsStatus,
                  style: const TextStyle(
                    fontSize: 11,
                    color: AppTheme.neutralGray,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),

            // Discrepancy Alert Banner (if manual vs CV counts diverge)
            if (passengerState.hasDiscrepancy) ...<Widget>[
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppTheme.warningLight,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppTheme.warningOrange, width: 1.5),
                ),
                child: Row(
                  children: <Widget>[
                    const Icon(Icons.warning_amber_rounded, color: AppTheme.warningOrange, size: 28),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        passengerState.discrepancyMessage ??
                            'Discrepancy detected between manual clicks and CV camera count.',
                        style: const TextStyle(
                          color: AppTheme.warningOrange,
                          fontWeight: FontWeight.bold,
                          fontSize: 13,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
            ],

            // Big Central Onboard Display
            OnboardDisplay(
              currentCount: passengerState.onboardCount,
              capacity: _vehicleCapacity,
              hasDiscrepancy: passengerState.hasDiscrepancy,
            ),
            const SizedBox(height: 16),

            // Mini Stats Row
            Row(
              children: <Widget>[
                Expanded(
                  child: TripStatCard(
                    title: 'Total Boarded',
                    value: '${passengerState.totalBoarded}',
                    icon: Icons.person_add_alt,
                    color: AppTheme.successGreen,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: TripStatCard(
                    title: 'Total Alighted',
                    value: '${passengerState.totalAlighted}',
                    icon: Icons.person_remove_alt_1,
                    color: AppTheme.warningOrange,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: TripStatCard(
                    title: 'Cash Collected',
                    value: Formatters.formatCurrency(passengerState.actualRevenue),
                    icon: Icons.payments,
                    color: AppTheme.primaryBlue,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 18),

            // Tab Selector between Counter and Passenger List
            SegmentedButton<int>(
              segments: const <ButtonSegment<int>>[
                ButtonSegment<int>(
                  value: 0,
                  icon: Icon(Icons.touch_app),
                  label: Text('Counting Pad'),
                ),
                ButtonSegment<int>(
                  value: 1,
                  icon: Icon(Icons.receipt_long),
                  label: Text('Fares & List'),
                ),
              ],
              selected: <int>{_selectedTabIndex},
              onSelectionChanged: (Set<int> newSelection) {
                setState(() {
                  _selectedTabIndex = newSelection.first;
                });
              },
            ),
            const SizedBox(height: 18),

            // Main Content Area based on Tab
            if (_selectedTabIndex == 0) ...<Widget>[
              // Big +1 / -1 buttons
              CounterWidget(
                canAlight: passengerState.onboardCount > 0,
                onBoard: () {
                  ref.read(passengerProvider.notifier).boardPassenger(
                        tripId: activeTrip.id,
                      );
                },
                onAlight: () {
                  ref.read(passengerProvider.notifier).alightPassenger(
                        tripId: activeTrip.id,
                      );
                },
              ),
            ] else ...<Widget>[
              // Fare collection & list
              FareTrackerWidget(
                estimatedRevenue: passengerState.estimatedRevenue,
                actualRevenue: passengerState.actualRevenue,
                onQuickCollect: (double fare) {
                  // Mark the first unpaid passenger as paid
                  PassengerEvent? unpaid;
                  for (final PassengerEvent e in passengerState.events) {
                    if (e.eventType == EventType.board && !e.isPaid) {
                      unpaid = e;
                      break;
                    }
                  }
                  if (unpaid != null && unpaid.id.isNotEmpty) {
                    ref.read(passengerProvider.notifier).markFarePaid(
                          tripId: activeTrip.id,
                          eventId: unpaid.id,
                          fare: fare,
                        );
                  } else {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('No unpaid boarded passengers to mark paid.')),
                    );
                  }
                },
              ),
              const SizedBox(height: 16),
              PassengerList(
                events: passengerState.events,
                onToggleFare: (PassengerEvent event) {
                  if (!event.isPaid) {
                    ref.read(passengerProvider.notifier).markFarePaid(
                          tripId: activeTrip.id,
                          eventId: event.id,
                          fare: event.fareAmount > 0 ? event.fareAmount : 15.0,
                        );
                  }
                },
              ),
            ],
            const SizedBox(height: 32),

            // End Trip Button at the bottom
            OutlinedButton.icon(
              onPressed: () => _confirmEndTrip(activeTrip),
              style: OutlinedButton.styleFrom(
                foregroundColor: AppTheme.dangerRed,
                side: const BorderSide(color: AppTheme.dangerRed, width: 2),
              ),
              icon: const Icon(Icons.stop_circle_rounded),
              label: const Text('COMPLETE TRIP'),
            ),
            const SizedBox(height: 16),
          ],
        ),
      ),
    );
  }
}
