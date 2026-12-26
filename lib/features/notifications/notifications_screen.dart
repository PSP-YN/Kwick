import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_spacing.dart';
import '../../core/theme/app_text_styles.dart';
import '../../core/utilities/date_formatter.dart';
import '../../shared/services/supabase_service.dart';
import '../../shared/widgets/empty_state_view.dart';
import '../../shared/widgets/error_state_view.dart';
import '../../shared/widgets/loading_indicator.dart';
import '../customer/customer_controller.dart';

class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final notificationsAsync = ref.watch(userNotificationsProvider);

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => ref.invalidate(userNotificationsProvider),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async => ref.invalidate(userNotificationsProvider),
        child: notificationsAsync.when(
          data: (items) {
            if (items.isEmpty) {
              return const EmptyStateView(
                icon: Icons.notifications_none,
                title: 'All Caught Up',
                message: 'Updates about your Kwick bookings will appear here.',
              );
            }

            return ListView.builder(
              padding: AppSpacing.paddingScreen,
              itemCount: items.length,
              itemBuilder: (context, index) {
                final item = items[index];
                return Card(
                  margin: const EdgeInsets.only(bottom: AppSpacing.sm),
                  color: item.isRead
                      ? AppColors.surface
                      : AppColors.infoBackground,
                  child: ListTile(
                    leading: Icon(
                      item.isRead
                          ? Icons.notifications_none
                          : Icons.notifications_active,
                      color: item.isRead
                          ? AppColors.textMuted
                          : AppColors.primary,
                    ),
                    title: Text(
                      item.title,
                      style: AppTextStyles.headingSmall.copyWith(
                        fontWeight: item.isRead
                            ? FontWeight.w500
                            : FontWeight.w700,
                      ),
                    ),
                    subtitle: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const SizedBox(height: 2.0),
                        Text(item.body, style: AppTextStyles.bodySmall),
                        const SizedBox(height: 4.0),
                        Text(
                          DateFormatter.formatRelative(item.createdAt),
                          style: AppTextStyles.bodySmall.copyWith(
                            color: AppColors.textMuted,
                            fontSize: 11.0,
                          ),
                        ),
                      ],
                    ),
                    onTap: () async {
                      if (!item.isRead) {
                        await ref
                            .read(supabaseServiceProvider)
                            .markNotificationRead(item.id);
                        ref.invalidate(userNotificationsProvider);
                      }
                    },
                  ),
                );
              },
            );
          },
          loading: () => const LoadingIndicator(),
          error: (err, _) => ErrorStateView(
            message: err.toString(),
            onRetry: () => ref.invalidate(userNotificationsProvider),
          ),
        ),
      ),
    );
  }
}
