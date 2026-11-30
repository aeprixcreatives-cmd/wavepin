/// Type of passenger count event
enum EventType {
  board,
  alight,
  farePayment;

  static EventType fromString(String type) {
    switch (type.toUpperCase()) {
      case 'BOARD':
        return EventType.board;
      case 'ALIGHT':
        return EventType.alight;
      case 'FARE_PAYMENT':
      case 'FAREPAYMENT':
        return EventType.farePayment;
      default:
        return EventType.board;
    }
  }

  String toDbString() {
    switch (this) {
      case EventType.board:
        return 'BOARD';
      case EventType.alight:
        return 'ALIGHT';
      case EventType.farePayment:
        return 'FARE_PAYMENT';
    }
  }
}

/// Source of the passenger event (Driver tap vs Computer Vision detection)
enum EventSource {
  manual,
  cv;

  static EventSource fromString(String src) {
    switch (src.toUpperCase()) {
      case 'CV':
        return EventSource.cv;
      case 'MANUAL':
      default:
        return EventSource.manual;
    }
  }

  String toDbString() => name.toUpperCase();
}

/// PassengerEvent model for boarding, alighting, and fare collection events
class PassengerEvent {
  final String id;
  final String tripId;
  final EventType eventType;
  final EventSource source;
  final int? passengerIndex;
  final DateTime timestamp;
  final double? latitude;
  final double? longitude;
  final double fareAmount;
  final bool isPaid;
  final String? notes;
  final bool isSynced;

  const PassengerEvent({
    required this.id,
    required this.tripId,
    required this.eventType,
    this.source = EventSource.manual,
    this.passengerIndex,
    required this.timestamp,
    this.latitude,
    this.longitude,
    this.fareAmount = 0.0,
    this.isPaid = false,
    this.notes,
    this.isSynced = false,
  });

  factory PassengerEvent.fromJson(Map<String, dynamic> json) {
    return PassengerEvent(
      id: json['id'] as String? ?? '',
      tripId: json['tripId'] as String? ?? json['trip_id'] as String? ?? '',
      eventType: EventType.fromString(
          json['eventType'] as String? ?? json['event_type'] as String? ?? 'BOARD'),
      source: EventSource.fromString(
          json['source'] as String? ?? 'MANUAL'),
      passengerIndex: json['passengerIndex'] as int? ?? json['passenger_index'] as int?,
      timestamp: json['timestamp'] != null
          ? DateTime.parse(json['timestamp'] as String)
          : DateTime.now(),
      latitude: (json['latitude'] as num? ?? json['lat'] as num?)?.toDouble(),
      longitude: (json['longitude'] as num? ?? json['lng'] as num?)?.toDouble(),
      fareAmount: (json['fareAmount'] as num? ?? json['fare_amount'] as num? ?? 0.0).toDouble(),
      isPaid: json['isPaid'] as bool? ?? (json['is_paid'] == 1 || json['is_paid'] == true),
      notes: json['notes'] as String?,
      isSynced: json['isSynced'] as bool? ?? (json['is_synced'] == 1 || json['is_synced'] == true),
    );
  }

  Map<String, dynamic> toJson() {
    return <String, dynamic>{
      'id': id,
      'tripId': tripId,
      'eventType': eventType.toDbString(),
      'source': source.toDbString(),
      'passengerIndex': passengerIndex,
      'timestamp': timestamp.toIso8601String(),
      'latitude': latitude,
      'longitude': longitude,
      'fareAmount': fareAmount,
      'isPaid': isPaid,
      'notes': notes,
      'isSynced': isSynced,
    };
  }

  Map<String, dynamic> toSqliteMap() {
    return <String, dynamic>{
      'id': id,
      'trip_id': tripId,
      'event_type': eventType.toDbString(),
      'source': source.toDbString(),
      'passenger_index': passengerIndex,
      'timestamp': timestamp.toIso8601String(),
      'latitude': latitude,
      'longitude': longitude,
      'fare_amount': fareAmount,
      'is_paid': isPaid ? 1 : 0,
      'notes': notes,
      'is_synced': isSynced ? 1 : 0,
    };
  }

  PassengerEvent copyWith({
    String? id,
    String? tripId,
    EventType? eventType,
    EventSource? source,
    int? passengerIndex,
    DateTime? timestamp,
    double? latitude,
    double? longitude,
    double? fareAmount,
    bool? isPaid,
    String? notes,
    bool? isSynced,
  }) {
    return PassengerEvent(
      id: id ?? this.id,
      tripId: tripId ?? this.tripId,
      eventType: eventType ?? this.eventType,
      source: source ?? this.source,
      passengerIndex: passengerIndex ?? this.passengerIndex,
      timestamp: timestamp ?? this.timestamp,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
      fareAmount: fareAmount ?? this.fareAmount,
      isPaid: isPaid ?? this.isPaid,
      notes: notes ?? this.notes,
      isSynced: isSynced ?? this.isSynced,
    );
  }
}
