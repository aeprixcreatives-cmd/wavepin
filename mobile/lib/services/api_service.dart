import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../config/constants.dart';

/// Centralized HTTP client using Dio with interceptors for authentication
/// and error handling.
class ApiService {
  late final Dio dio;

  ApiService() {
    dio = Dio(
      BaseOptions(
        baseUrl: AppConstants.apiBaseUrl,
        connectTimeout: const Duration(milliseconds: AppConstants.connectTimeoutMs),
        receiveTimeout: const Duration(milliseconds: AppConstants.receiveTimeoutMs),
        headers: <String, dynamic>{
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      ),
    );

    _setupInterceptors();
  }

  void _setupInterceptors() {
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (RequestOptions options, RequestInterceptorHandler handler) async {
          // Attach bearer token if stored in shared preferences
          final SharedPreferences prefs = await SharedPreferences.getInstance();
          final String? token = prefs.getString(AppConstants.keyAuthToken);

          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          return handler.next(options);
        },
        onResponse: (Response<dynamic> response, ResponseInterceptorHandler handler) {
          return handler.next(response);
        },
        onError: (DioException error, ErrorInterceptorHandler handler) async {
          final String path = error.requestOptions.path;
          final bool isAuthPath = path.contains('/auth/login') || path.contains('/auth/refresh');
          // Handle 401 Unauthorized token refresh
          if (error.response?.statusCode == 401 && !isAuthPath) {
            final bool refreshed = await _refreshToken();
            if (refreshed) {
              // Retry original request
              try {
                final RequestOptions options = error.requestOptions;
                final SharedPreferences prefs = await SharedPreferences.getInstance();
                final String? newToken = prefs.getString(AppConstants.keyAuthToken);
                options.headers['Authorization'] = 'Bearer $newToken';
                final Response<dynamic> response = await dio.fetch(options);
                return handler.resolve(response);
              } catch (e) {
                return handler.next(error);
              }
            }
          }
          return handler.next(error);
        },
      ),
    );
  }

  Future<bool> _refreshToken() async {
    try {
      final SharedPreferences prefs = await SharedPreferences.getInstance();
      final String? refreshToken = prefs.getString(AppConstants.keyRefreshToken);
      if (refreshToken == null || refreshToken.isEmpty) return false;

      final Dio refreshDio = Dio(
        BaseOptions(
          baseUrl: AppConstants.apiBaseUrl,
          connectTimeout: const Duration(milliseconds: AppConstants.connectTimeoutMs),
          receiveTimeout: const Duration(milliseconds: AppConstants.receiveTimeoutMs),
        ),
      );
      final Response<dynamic> response = await refreshDio.post(
        '/auth/refresh',
        data: <String, dynamic>{'refreshToken': refreshToken},
      );

      if (response.statusCode == 200 && response.data != null) {
        final Map<String, dynamic> raw = response.data as Map<String, dynamic>;
        final Map<String, dynamic> data =
            raw['data'] is Map<String, dynamic> ? raw['data'] as Map<String, dynamic> : raw;
        final String? newAccessToken = data['accessToken'] as String? ?? data['token'] as String?;
        final String? newRefreshToken = data['refreshToken'] as String?;
        if (newAccessToken != null && newAccessToken.isNotEmpty) {
          await prefs.setString(AppConstants.keyAuthToken, newAccessToken);
          if (newRefreshToken != null && newRefreshToken.isNotEmpty) {
            await prefs.setString(AppConstants.keyRefreshToken, newRefreshToken);
          }
          return true;
        }
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  // Generic HTTP methods
  Future<Response<T>> get<T>(
    String path, {
    Map<String, dynamic>? queryParameters,
    Options? options,
  }) async {
    return await dio.get<T>(path, queryParameters: queryParameters, options: options);
  }

  Future<Response<T>> post<T>(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Options? options,
  }) async {
    return await dio.post<T>(path, data: data, queryParameters: queryParameters, options: options);
  }

  Future<Response<T>> put<T>(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Options? options,
  }) async {
    return await dio.put<T>(path, data: data, queryParameters: queryParameters, options: options);
  }

  Future<Response<T>> patch<T>(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Options? options,
  }) async {
    return await dio.patch<T>(path, data: data, queryParameters: queryParameters, options: options);
  }

  Future<Response<T>> delete<T>(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Options? options,
  }) async {
    return await dio.delete<T>(path, data: data, queryParameters: queryParameters, options: options);
  }
}
