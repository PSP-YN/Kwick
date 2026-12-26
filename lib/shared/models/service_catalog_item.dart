/// Service catalog / standardized rate-card item corresponding to public.service_catalog
class ServiceCatalogItem {
  final String id;
  final String categoryId;
  final String title;
  final String? description;
  final int basePriceMinor;
  final bool isInspectionFee;
  final int estimatedDurationMins;
  final bool isActive;
  final int sortOrder;

  const ServiceCatalogItem({
    required this.id,
    required this.categoryId,
    required this.title,
    this.description,
    required this.basePriceMinor,
    this.isInspectionFee = false,
    this.estimatedDurationMins = 60,
    this.isActive = true,
    this.sortOrder = 0,
  });

  factory ServiceCatalogItem.fromJson(Map<String, dynamic> json) {
    return ServiceCatalogItem(
      id: json['id'] as String,
      categoryId: json['category_id'] as String,
      title: json['title'] as String,
      description: json['description'] as String?,
      basePriceMinor: (json['base_price_minor'] as num?)?.toInt() ?? 0,
      isInspectionFee: json['is_inspection_fee'] as bool? ?? false,
      estimatedDurationMins:
          (json['estimated_duration_mins'] as num?)?.toInt() ?? 60,
      isActive: json['is_active'] as bool? ?? true,
      sortOrder: (json['sort_order'] as num?)?.toInt() ?? 0,
    );
  }
}
