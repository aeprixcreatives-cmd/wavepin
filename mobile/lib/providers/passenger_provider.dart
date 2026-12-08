import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import '../config/constants.dart';
import '../models/passenger_event.dart';
import '../models/trip.dart';
import '../services/local_db_service.dart';
import '../services/sync_service.dart';
import 'trip_provider.dart';

class PassengerState {
  final int onboardCount;
  final int totalBoarded;
  final int totalAlighted;
  final int cvBoarded;
  final int cvAlighted;
  final double estimatedRevenue;
  final double actualRevenue;
  final List<PassengerEvent> events;
  final bool hasDiscrepancy;
  final String? discrepancyMessage;

  const PassengerState({
    this.onboardCount = 0,
    this.totalBoarded = 0,
    this.totalAlighted = 0,
    this.cvBoarded = 0,
    this.cvAlighted = 0,
    this.estimatedRevenue = 0.0,
    this.actualRevenue = 0.0,
    this.events = const <PassengerEvent>[],
    this.hasDiscrepancy = false,
    this.discrepancyMessage,
  });

  PassengerState copyWith({
    int? onboardCount,
    int? totalBoarded,
    int? totalAlighted,
    int? cvBoarded,
    int? cvAlighted,
    double? estimatedRevenue,
    double? actualRevenue,
    List<PassengerEvent>? events,
    bool? hasDiscrepancy,
    String? discrepancyMessage,
  }) {
    return PassengerState(
      onboardCount: onboardCount ?? this.onboardCount,
      totalBoarded: totalBoarded ?? this.totalBoarded,
      totalAlighted: totalAlighted ?? this.totalAlighted,
      cvBoarded: cvBoarded ?? this.cvBoarded,
      cvAlighted: cvAlighted ?? this.cvAlighted,
      estimatedRevenue: estimatedRevenue ?? this.estimatedRevenue,
      actualRevenue: actualRevenue ?? this.actualRevenue,
      events: events ?? this.events,
      hasDiscrepancy: hasDiscrepancy ?? this.hasDiscrepancy,
      discrepancyMessage: discrepancyMessage,
    );
  }
}

class PassengerNotifier extends StateNotifier<PassengerState> {
  final LocalDbService _localDbService;
  final SyncService _syncService;
  String? _activeTripId;

  PassengerNotifier({
    required LocalDbService localDbService,
    required SyncService syncService,
  })  : _localDbService = localDbService,
        _syncService = syncService,
        super(const PassengerState());

  Future<void> _persistTripTallies(String tripId) async {
    final Trip? existing = await _localDbService.getTripById(tripId);
    if (existing == null) return;
    await _localDbService.updateTrip(
      existing.copyWith(
        currentPassengerCount: state.onboardCount,
        totalBoarded: state.totalBoarded,
        totalAlighted: state.totalAlighted,
        cvBoarded: state.cvBoarded,
        cvAlighted: state.cvAlighted,
        estimatedRevenue: state.estimatedRevenue,
        actualRevenue: state.actualRevenue,
      ),
    );
  }

  /// Driver/Conductor taps '+1 Board'
  Future<void> boardPassenger({
    required String tripId,
    double? fareAmount,
    double? latitude,
    double? longitude,
  }) async {
    _activeTripId = tripId;
    final double fare = fareAmount ?? AppConstants.defaultBaseFare;
    final int newBoarded = state.totalBoarded + 1;
    final int newOnboard = state.onboardCount + 1;
    final double newEstRevenue = state.estimatedRevenue + fare;

    final PassengerEvent event = PassengerEvent(
      id: const Uuid().v4(),
      tripId: tripId,
      eventType: EventType.board,
      source: EventSource.manual,
      passengerIndex: newBoarded,
      timestamp: DateTime.now(),
      latitude: latitude,
      longitude: longitude,
      fareAmount: fare,
      isPaid: false,
    );

    await _localDbService.insertPassengerEvent(event);
    await _syncService.queueRequest(
      endpoint: '/events/board',
      method: 'POST',
      payload: <String, dynamic>{
        'tripId': tripId,
        'direction': 'BOARDING',
        'count': 1,
        '_localEventId': event.id,
        if (latitude != null) 'latitude': latitude,
        if (longitude != null) 'longitude': longitude,
      },
    );

    state = state.copyWith(
      onboardCount: newOnboard,
      totalBoarded: newBoarded,
      estimatedRevenue: newEstRevenue,
      events: <PassengerEvent>[event, ...state.events],
    );

    await _persistTripTallies(tripId);
    _checkDiscrepancy();
  }

  /// Driver/Conductor taps '-1 Alight'
  Future<void> alightPassenger({
    required String tripId,
    double? latitude,
    double? longitude,
  }) async {
    if (state.onboardCount <= 0) return;
    _activeTripId = tripId;

    final int newAlighted = state.totalAlighted + 1;
    final int newOnboard = state.onboardCount - 1;

    final PassengerEvent event = PassengerEvent(
      id: const Uuid().v4(),
      tripId: tripId,
      eventType: EventType.alight,
      source: EventSource.manual,
      timestamp: DateTime.now(),
      latitude: latitude,
      longitude: longitude,
    );

    await _localDbService.insertPassengerEvent(event);
    await _syncService.queueRequest(
      endpoint: '/events/alight',
      method: 'POST',
      payload: <String, dynamic>{
        'tripId': tripId,
        'direction': 'ALIGHTING',
        'count': 1,
        '_localEventId': event.id,
        if (latitude != null) 'latitude': latitude,
        if (longitude != null) 'longitude': longitude,
      },
    );

    state = state.copyWith(
      onboardCount: newOnboard,
      totalAlighted: newAlighted,
      events: <PassengerEvent>[event, ...state.events],
    );

    await _persistTripTallies(tripId);
    _checkDiscrepancy();
  }

  /// Mark fare payment collected for a passenger
  Future<void> markFarePaid({
    required String tripId,
    required String eventId,
    required double fare,
    String fareType = 'REGULAR',
  }) async {
    _activeTripId = tripId;
    PassengerEvent? updatedEvent;
    final List<PassengerEvent> updatedList = state.events.map((PassengerEvent e) {
      if (e.id == eventId) {
        updatedEvent = e.copyWith(isPaid: true, fareAmount: fare);
        return updatedEvent!;
      }
      return e;
    }).toList();

    final double newActual = state.actualRevenue + fare;

    state = state.copyWith(
      events: updatedList,
      actualRevenue: newActual,
    );

    if (updatedEvent != null) {
      await _localDbService.insertPassengerEvent(updatedEvent!);
    }

    await _persistTripTallies(tripId);
    await _syncService.queueRequest(
      endpoint: '/events/fare',
      method: 'POST',
      payload: <String, dynamic>{
        'tripId': tripId,
        'fareType': fareType,
        'fareAmount': fare,
        'passengerCount': 1,
        '_localEventId': eventId,
      },
    );
  }

  /// Update count verified by Computer Vision camera
  Future<void> updateCvCount({required int cvBoarded, required int cvAlighted}) async {
    state = state.copyWith(
      cvBoarded: cvBoarded,
      cvAlighted: cvAlighted,
    );
    if (_activeTripId != null) {
      await _persistTripTallies(_activeTripId!);
    }
    _checkDiscrepancy();
  }

  /// Apply live passenger update streamed over Socket.IO
  Future<void> applySocketPassengerUpdate(Map<String, dynamic> data) async {
    final String source = (data['source'] as String? ?? '').toUpperCase();
    if (source != 'COMPUTER_VISION') return;

    final String direction = (data['direction'] as String? ?? '').toUpperCase();
    final int delta = (data['delta'] as num?)?.toInt() ?? 1;
    final int step = delta.abs() > 0 ? delta.abs() : 1;

    int nextCvBoarded = state.cvBoarded;
    int nextCvAlighted = state.cvAlighted;
    if (direction == 'ALIGHTING' || direction == 'ALIGHT' || delta < 0) {
      nextCvAlighted += step;
    } else {
      nextCvBoarded += step;
    }

    await updateCvCount(cvBoarded: nextCvBoarded, cvAlighted: nextCvAlighted);
  }

  void applyDiscrepancyAlert(Map<String, dynamic> data) {
    final String? msg = data['message'] as String? ?? data['description'] as String?;
    state = state.copyWith(
      hasDiscrepancy: true,
      discrepancyMessage: msg ?? 'Discrepancy alert flagged between conductor and CV count.',
    );
  }

  void _checkDiscrepancy() {
    final int cvNet = state.cvBoarded - state.cvAlighted;
    final int manualNet = state.onboardCount;
    final int diff = (cvNet - manualNet).abs();

    if (diff >= 3 && state.cvBoarded > 0) {
      state = state.copyWith(
        hasDiscrepancy: true,
        discrepancyMessage: 'Count mismatch: Manual $manualNet vs CV $cvNet passengers',
      );
    } else {
      state = state.copyWith(
        hasDiscrepancy: false,
        discrepancyMessage: null,
      );
    }
  }

  /// Reset state and reload persisted local events for a trip
  Future<void> resetForTrip(Trip? trip) async {
    if (trip == null) {
      _activeTripId = null;
      state = const PassengerState();
      return;
    }
    _activeTripId = trip.id;
    final List<PassengerEvent> savedEvents = await _localDbService.getEventsForTrip(trip.id);
    state = PassengerState(
      onboardCount: trip.currentPassengerCount,
      totalBoarded: trip.totalBoarded,
      totalAlighted: trip.totalAlighted,
      cvBoarded: trip.cvBoarded,
      cvAlighted: trip.cvAlighted,
      estimatedRevenue: trip.estimatedRevenue,
      actualRevenue: trip.actualRevenue,
      events: savedEvents.reversed.toList(),
    );
    _checkDiscrepancy();
  }
}

final StateNotifierProvider<PassengerNotifier, PassengerState> passengerProvider =
    StateNotifierProvider<PassengerNotifier, PassengerState>((Ref ref) {
  final LocalDbService localDb = ref.watch(localDbServiceProvider);
  final SyncService sync = ref.watch(syncServiceProvider);
  return PassengerNotifier(
    localDbService: localDb,
    syncService: sync,
  );
});
