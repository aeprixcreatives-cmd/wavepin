/// User role constants matching the backend database
enum UserRole {
  admin,
  operator,
  driver,
  conductor;

  static UserRole fromString(String role) {
    switch (role.toUpperCase()) {
      case 'ADMIN':
        return UserRole.admin;
      case 'OPERATOR':
        return UserRole.operator;
      case 'DRIVER':
        return UserRole.driver;
      case 'CONDUCTOR':
        return UserRole.conductor;
      default:
        return UserRole.driver;
    }
  }

  String toDbString() => name.toUpperCase();
}

/// User model representing authenticated drivers, conductors, and operators
class User {
  final String id;
  final String email;
  final UserRole role;
  final String fullName;
  final String? phone;
  final bool isActive;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  const User({
    required this.id,
    required this.email,
    required this.role,
    required this.fullName,
    this.phone,
    this.isActive = true,
    this.createdAt,
    this.updatedAt,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    final String firstName = json['firstName'] as String? ?? json['first_name'] as String? ?? '';
    final String lastName = json['lastName'] as String? ?? json['last_name'] as String? ?? '';
    final String combinedName = '$firstName $lastName'.trim();
    final String fullName =
        json['fullName'] as String? ?? json['full_name'] as String? ?? combinedName;

    return User(
      id: json['id'] as String? ?? '',
      email: json['email'] as String? ?? '',
      role: UserRole.fromString(json['role'] as String? ?? 'DRIVER'),
      fullName: fullName,
      phone: json['phone'] as String?,
      isActive: json['isActive'] as bool? ?? json['is_active'] as bool? ?? true,
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'] as String)
          : null,
      updatedAt: json['updatedAt'] != null
          ? DateTime.tryParse(json['updatedAt'] as String)
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return <String, dynamic>{
      'id': id,
      'email': email,
      'role': role.toDbString(),
      'fullName': fullName,
      'phone': phone,
      'isActive': isActive,
      'createdAt': createdAt?.toIso8601String(),
      'updatedAt': updatedAt?.toIso8601String(),
    };
  }

  User copyWith({
    String? id,
    String? email,
    UserRole? role,
    String? fullName,
    String? phone,
    bool? isActive,
    DateTime? createdAt,
    DateTime? updatedAt,
  }) {
    return User(
      id: id ?? this.id,
      email: email ?? this.email,
      role: role ?? this.role,
      fullName: fullName ?? this.fullName,
      phone: phone ?? this.phone,
      isActive: isActive ?? this.isActive,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  @override
  String toString() => 'User(id: $id, fullName: $fullName, role: ${role.name})';
}
