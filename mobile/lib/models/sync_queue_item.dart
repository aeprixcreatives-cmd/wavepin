import 'dart:convert';

/// SyncQueueItem holds network requests stored locally when offline
class SyncQueueItem {
  final String id;
  final String endpoint;
  final String method;
  final Map<String, dynamic> payload;
  final DateTime createdAt;
  final int retryCount;
  final DateTime? lastAttempt;
  final String? error;

  const SyncQueueItem({
    required this.id,
    required this.endpoint,
    required this.method,
    required this.payload,
    required this.createdAt,
    this.retryCount = 0,
    this.lastAttempt,
    this.error,
  });

  factory SyncQueueItem.fromJson(Map<String, dynamic> json) {
    Map<String, dynamic> parsedPayload = <String, dynamic>{};
    if (json['payload'] is String) {
      try {
        parsedPayload = jsonDecode(json['payload'] as String) as Map<String, dynamic>;
      } catch (_) {}
    } else if (json['payload'] is Map) {
      parsedPayload = Map<String, dynamic>.from(json['payload'] as Map);
    }

    return SyncQueueItem(
      id: json['id'] as String? ?? '',
      endpoint: json['endpoint'] as String? ?? '',
      method: json['method'] as String? ?? 'POST',
      payload: parsedPayload,
      createdAt: json['createdAt'] != null
          ? DateTime.parse(json['createdAt'] as String)
          : json['created_at'] != null
              ? DateTime.parse(json['created_at'] as String)
              : DateTime.now(),
      retryCount: (json['retryCount'] as num? ?? json['retry_count'] as num? ?? 0).toInt(),
      lastAttempt: json['lastAttempt'] != null
          ? DateTime.tryParse(json['lastAttempt'] as String)
          : json['last_attempt'] != null
              ? DateTime.tryParse(json['last_attempt'] as String)
              : null,
      error: json['error'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return <String, dynamic>{
      'id': id,
      'endpoint': endpoint,
      'method': method,
      'payload': payload,
      'createdAt': createdAt.toIso8601String(),
      'retryCount': retryCount,
      'lastAttempt': lastAttempt?.toIso8601String(),
      'error': error,
    };
  }

  Map<String, dynamic> toSqliteMap() {
    return <String, dynamic>{
      'id': id,
      'endpoint': endpoint,
      'method': method,
      'payload': jsonEncode(payload),
      'created_at': createdAt.toIso8601String(),
      'retry_count': retryCount,
      'last_attempt': lastAttempt?.toIso8601String(),
      'error': error,
    };
  }

  SyncQueueItem copyWith({
    String? id,
    String? endpoint,
    String? method,
    Map<String, dynamic>? payload,
    DateTime? createdAt,
    int? retryCount,
    DateTime? lastAttempt,
    String? error,
  }) {
    return SyncQueueItem(
      id: id ?? this.id,
      endpoint: endpoint ?? this.endpoint,
      method: method ?? this.method,
      payload: payload ?? this.payload,
      createdAt: createdAt ?? this.createdAt,
      retryCount: retryCount ?? this.retryCount,
      lastAttempt: lastAttempt ?? this.lastAttempt,
      error: error ?? this.error,
    );
  }
}
