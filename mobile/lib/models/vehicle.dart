/// Vehicle model representing public transit units (jeepneys, buses, shuttles)
class Vehicle {
  final String id;
  final String plateNumber;
  final String model;
  final int capacity;
  final String status;
  final String? operatorId;
  final double? currentLat;
  final double? currentLng;
  final bool cvModuleConnected;

  const Vehicle({
    required this.id,
    required this.plateNumber,
    required this.model,
    required this.capacity,
    this.status = 'ACTIVE',
    this.operatorId,
    this.currentLat,
    this.currentLng,
    this.cvModuleConnected = false,
  });

  factory Vehicle.fromJson(Map<String, dynamic> json) {
    return Vehicle(
      id: json['id'] as String? ?? '',
      plateNumber: json['plateNumber'] as String? ?? json['plate_number'] as String? ?? '',
      model: json['model'] as String? ?? '',
      capacity: (json['capacity'] as num? ?? 20).toInt(),
      status: json['status'] as String? ?? 'ACTIVE',
      operatorId: json['operatorId'] as String? ?? json['operator_id'] as String?,
      currentLat: (json['currentLat'] as num? ?? json['current_lat'] as num?)?.toDouble(),
      currentLng: (json['currentLng'] as num? ?? json['current_lng'] as num?)?.toDouble(),
      cvModuleConnected: json['cvModuleConnected'] as bool? ??
          (json['cv_module_connected'] == 1 || json['cv_module_connected'] == true),
    );
  }

  Map<String, dynamic> toJson() {
    return <String, dynamic>{
      'id': id,
      'plateNumber': plateNumber,
      'model': model,
      'capacity': capacity,
      'status': status,
      'operatorId': operatorId,
      'currentLat': currentLat,
      'currentLng': currentLng,
      'cvModuleConnected': cvModuleConnected,
    };
  }

  Map<String, dynamic> toSqliteMap() {
    return <String, dynamic>{
      'id': id,
      'plate_number': plateNumber,
      'model': model,
      'capacity': capacity,
      'status': status,
      'operator_id': operatorId,
      'current_lat': currentLat,
      'current_lng': currentLng,
      'cv_module_connected': cvModuleConnected ? 1 : 0,
    };
  }

  Vehicle copyWith({
    String? id,
    String? plateNumber,
    String? model,
    int? capacity,
    String? status,
    String? operatorId,
    double? currentLat,
    double? currentLng,
    bool? cvModuleConnected,
  }) {
    return Vehicle(
      id: id ?? this.id,
      plateNumber: plateNumber ?? this.plateNumber,
      model: model ?? this.model,
      capacity: capacity ?? this.capacity,
      status: status ?? this.status,
      operatorId: operatorId ?? this.operatorId,
      currentLat: currentLat ?? this.currentLat,
      currentLng: currentLng ?? this.currentLng,
      cvModuleConnected: cvModuleConnected ?? this.cvModuleConnected,
    );
  }
}
