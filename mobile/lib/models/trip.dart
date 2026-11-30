/// Status of a transit trip
enum TripStatus {
  active,
  completed,
  cancelled;

  static TripStatus fromString(String status) {
    switch (status.toUpperCase()) {
      case 'ACTIVE':
      case 'IN_PROGRESS':
        return TripStatus.active;
      case 'COMPLETED':
        return TripStatus.completed;
      case 'CANCELLED':
        return TripStatus.cancelled;
      default:
        return TripStatus.active;
    }
  }

  String toDbString() => name.toUpperCase();
}

/// Trip model mapping to the `trips` table in the PostgreSQL/TimescaleDB schema
class Trip {
  final String id;
  final String vehicleId;
  final String driverId;
  final String routeId;
  final String? routeName;
  final DateTime startTime;
  final DateTime? endTime;
  final TripStatus status;
  final int initialPassengerCount;
  final int currentPassengerCount;
  final int totalBoarded;
  final int totalAlighted;
  final int cvBoarded;
  final int cvAlighted;
  final double estimatedRevenue;
  final double actualRevenue;
  final bool isSynced;

  const Trip({
    required this.id,
    required this.vehicleId,
    required this.driverId,
    required this.routeId,
    this.routeName,
    required this.startTime,
    this.endTime,
    this.status = TripStatus.active,
    this.initialPassengerCount = 0,
    this.currentPassengerCount = 0,
    this.totalBoarded = 0,
    this.totalAlighted = 0,
    this.cvBoarded = 0,
    this.cvAlighted = 0,
    this.estimatedRevenue = 0.0,
    this.actualRevenue = 0.0,
    this.isSynced = true,
  });

  factory Trip.fromJson(Map<String, dynamic> json) {
    final Map<String, dynamic>? routeObj =
        json['route'] is Map<String, dynamic> ? json['route'] as Map<String, dynamic> : null;
    final int boarded = (json['totalBoarded'] as num? ?? json['total_boarded'] as num? ?? 0).toInt();
    final int alighted = (json['totalAlighted'] as num? ?? json['total_alighted'] as num? ?? 0).toInt();
    final int computedOnboard = (boarded - alighted) < 0 ? 0 : (boarded - alighted);

    return Trip(
      id: json['id'] as String? ?? '',
      vehicleId: json['vehicleId'] as String? ?? json['vehicle_id'] as String? ?? '',
      driverId: json['driverId'] as String? ?? json['driver_id'] as String? ?? '',
      routeId: json['routeId'] as String? ?? json['route_id'] as String? ?? '',
      routeName: json['routeName'] as String? ??
          json['route_name'] as String? ??
          routeObj?['name'] as String?,
      startTime: json['startTime'] != null
          ? DateTime.parse(json['startTime'] as String)
          : json['start_time'] != null
              ? DateTime.parse(json['start_time'] as String)
              : DateTime.now(),
      endTime: json['endTime'] != null
          ? DateTime.tryParse(json['endTime'] as String)
          : json['end_time'] != null
              ? DateTime.tryParse(json['end_time'] as String)
              : null,
      status: TripStatus.fromString(json['status'] as String? ?? 'ACTIVE'),
      initialPassengerCount: (json['initialPassengerCount'] as num? ??
              json['initial_passenger_count'] as num? ??
              0)
          .toInt(),
      currentPassengerCount: (json['currentPassengerCount'] as num? ??
              json['current_passenger_count'] as num? ??
              computedOnboard)
          .toInt(),
      totalBoarded: boarded,
      totalAlighted: alighted,
      cvBoarded: (json['cvBoarded'] as num? ?? json['cv_boarded'] as num? ?? 0)
          .toInt(),
      cvAlighted:
          (json['cvAlighted'] as num? ?? json['cv_alighted'] as num? ?? 0)
              .toInt(),
      estimatedRevenue: double.tryParse(
            '${json['estimatedRevenue'] ?? json['estimated_revenue'] ?? json['revenueEstimated'] ?? 0}',
          ) ??
          0.0,
      actualRevenue: double.tryParse(
            '${json['actualRevenue'] ?? json['actual_revenue'] ?? json['revenueCollected'] ?? 0}',
          ) ??
          0.0,
      isSynced: json['isSynced'] as bool? ??
          (json['is_synced'] == 1 || json['is_synced'] == true),
    );
  }

  Map<String, dynamic> toJson() {
    return <String, dynamic>{
      'id': id,
      'vehicleId': vehicleId,
      'driverId': driverId,
      'routeId': routeId,
      'routeName': routeName,
      'startTime': startTime.toIso8601String(),
      'endTime': endTime?.toIso8601String(),
      'status': status.toDbString(),
      'initialPassengerCount': initialPassengerCount,
      'currentPassengerCount': currentPassengerCount,
      'totalBoarded': totalBoarded,
      'totalAlighted': totalAlighted,
      'cvBoarded': cvBoarded,
      'cvAlighted': cvAlighted,
      'estimatedRevenue': estimatedRevenue,
      'actualRevenue': actualRevenue,
      'isSynced': isSynced,
    };
  }

  Map<String, dynamic> toSqliteMap() {
    return <String, dynamic>{
      'id': id,
      'vehicle_id': vehicleId,
      'driver_id': driverId,
      'route_id': routeId,
      'route_name': routeName,
      'start_time': startTime.toIso8601String(),
      'end_time': endTime?.toIso8601String(),
      'status': status.toDbString(),
      'initial_passenger_count': initialPassengerCount,
      'current_passenger_count': currentPassengerCount,
      'total_boarded': totalBoarded,
      'total_alighted': totalAlighted,
      'cv_boarded': cvBoarded,
      'cv_alighted': cvAlighted,
      'estimated_revenue': estimatedRevenue,
      'actual_revenue': actualRevenue,
      'is_synced': isSynced ? 1 : 0,
    };
  }

  Trip copyWith({
    String? id,
    String? vehicleId,
    String? driverId,
    String? routeId,
    String? routeName,
    DateTime? startTime,
    DateTime? endTime,
    TripStatus? status,
    int? initialPassengerCount,
    int? currentPassengerCount,
    int? totalBoarded,
    int? totalAlighted,
    int? cvBoarded,
    int? cvAlighted,
    double? estimatedRevenue,
    double? actualRevenue,
    bool? isSynced,
  }) {
    return Trip(
      id: id ?? this.id,
      vehicleId: vehicleId ?? this.vehicleId,
      driverId: driverId ?? this.driverId,
      routeId: routeId ?? this.routeId,
      routeName: routeName ?? this.routeName,
      startTime: startTime ?? this.startTime,
      endTime: endTime ?? this.endTime,
      status: status ?? this.status,
      initialPassengerCount:
          initialPassengerCount ?? this.initialPassengerCount,
      currentPassengerCount:
          currentPassengerCount ?? this.currentPassengerCount,
      totalBoarded: totalBoarded ?? this.totalBoarded,
      totalAlighted: totalAlighted ?? this.totalAlighted,
      cvBoarded: cvBoarded ?? this.cvBoarded,
      cvAlighted: cvAlighted ?? this.cvAlighted,
      estimatedRevenue: estimatedRevenue ?? this.estimatedRevenue,
      actualRevenue: actualRevenue ?? this.actualRevenue,
      isSynced: isSynced ?? this.isSynced,
    );
  }
}
