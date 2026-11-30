import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../config/constants.dart';
import '../models/user.dart';
import 'api_service.dart';

/// Authentication service handling login, token caching, logout, and profile
class AuthService {
  final ApiService _apiService;

  AuthService({ApiService? apiService}) : _apiService = apiService ?? ApiService();

  /// Login with email and password
  Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    try {
      final Response<dynamic> response = await _apiService.post<dynamic>(
        '/auth/login',
        data: <String, dynamic>{
          'email': email,
          'password': password,
        },
      );

      final Map<String, dynamic> raw = response.data as Map<String, dynamic>;
      final Map<String, dynamic> data =
          raw['data'] is Map<String, dynamic> ? raw['data'] as Map<String, dynamic> : raw;
      final String token = data['accessToken'] as String? ?? data['token'] as String? ?? '';
      final String refreshToken = data['refreshToken'] as String? ?? '';
      final User user = User.fromJson(data['user'] as Map<String, dynamic>);

      await _saveSession(token: token, refreshToken: refreshToken, user: user);

      return <String, dynamic>{
        'success': true,
        'user': user,
        'token': token,
      };
    } on DioException catch (e) {
      final String message = e.response?.data?['message'] as String? ?? 'Login failed. Check credentials.';
      return <String, dynamic>{
        'success': false,
        'error': message,
      };
    } catch (e) {
      return <String, dynamic>{
        'success': false,
        'error': e.toString(),
      };
    }
  }

  /// Fetch current user profile
  Future<User?> getCurrentUser() async {
    try {
      final Response<dynamic> response = await _apiService.get('/auth/me');
      if (response.statusCode == 200 && response.data != null) {
        final Map<String, dynamic> raw = response.data as Map<String, dynamic>;
        final Map<String, dynamic> data =
            raw['data'] is Map<String, dynamic> ? raw['data'] as Map<String, dynamic> : raw;
        final User user = User.fromJson(data['user'] as Map<String, dynamic>? ?? data);
        final SharedPreferences prefs = await SharedPreferences.getInstance();
        await prefs.setString(AppConstants.keyUserData, jsonEncode(user.toJson()));
        return user;
      }
    } catch (_) {
      // Return cached user if network fails
      return await getStoredUser();
    }
    return null;
  }

  /// Retrieve stored token from SharedPreferences
  Future<String?> getStoredToken() async {
    final SharedPreferences prefs = await SharedPreferences.getInstance();
    return prefs.getString(AppConstants.keyAuthToken);
  }

  /// Retrieve cached user from SharedPreferences
  Future<User?> getStoredUser() async {
    final SharedPreferences prefs = await SharedPreferences.getInstance();
    final String? userRaw = prefs.getString(AppConstants.keyUserData);
    if (userRaw != null) {
      try {
        return User.fromJson(jsonDecode(userRaw) as Map<String, dynamic>);
      } catch (_) {}
    }
    return null;
  }

  /// Logout and clear saved session
  Future<void> logout() async {
    try {
      await _apiService.post<dynamic>('/auth/logout');
    } catch (_) {
      // Ignore network failures on logout
    } finally {
      final SharedPreferences prefs = await SharedPreferences.getInstance();
      await prefs.remove(AppConstants.keyAuthToken);
      await prefs.remove(AppConstants.keyRefreshToken);
      await prefs.remove(AppConstants.keyUserData);
      await prefs.remove(AppConstants.keyActiveTripId);
    }
  }

  Future<void> _saveSession({
    required String token,
    required String refreshToken,
    required User user,
  }) async {
    final SharedPreferences prefs = await SharedPreferences.getInstance();
    await prefs.setString(AppConstants.keyAuthToken, token);
    await prefs.setString(AppConstants.keyRefreshToken, refreshToken);
    await prefs.setString(AppConstants.keyUserData, jsonEncode(user.toJson()));
  }
}
