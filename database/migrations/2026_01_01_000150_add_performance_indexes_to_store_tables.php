<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private function indexExists(string $table, string $indexName): bool
    {
        if (! Schema::hasTable($table)) {
            return true;
        }

        $driver = DB::getDriverName();
        if ($driver === 'mysql' || $driver === 'mariadb') {
            $database = DB::getDatabaseName();
            return DB::table('information_schema.statistics')
                ->where('table_schema', $database)
                ->where('table_name', $table)
                ->where('index_name', $indexName)
                ->exists();
        }

        // SQLite / Postgres fallback via Schema::getIndexes()
        foreach (Schema::getIndexes($table) as $idx) {
            if (($idx['name'] ?? null) === $indexName) {
                return true;
            }
        }

        return false;
    }

    private function addIndexIfMissing(string $table, array $columns, string $indexName): void
    {
        if (! Schema::hasTable($table)) {
            return;
        }

        foreach ($columns as $col) {
            if (! Schema::hasColumn($table, $col)) {
                return;
            }
        }

        if ($this->indexExists($table, $indexName)) {
            return;
        }

        Schema::table($table, function (Blueprint $tableBlueprint) use ($columns, $indexName) {
            $tableBlueprint->index($columns, $indexName);
        });
    }

    private function dropIndexIfExists(string $table, string $indexName): void
    {
        if (! Schema::hasTable($table) || ! $this->indexExists($table, $indexName)) {
            return;
        }

        Schema::table($table, function (Blueprint $tableBlueprint) use ($indexName) {
            $tableBlueprint->dropIndex($indexName);
        });
    }

    public function up(): void
    {
        // 1. users: admin customers/staff filtering, phone search, login activity
        $this->addIndexIfMissing('users', ['role', 'is_active', 'created_at'], 'idx_users_role_active_created');
        $this->addIndexIfMissing('users', ['phone'], 'idx_users_phone');
        $this->addIndexIfMissing('users', ['last_login_at'], 'idx_users_last_login');

        // 2. categories: storefront nav & featured sorting
        $this->addIndexIfMissing('categories', ['is_active', 'sort_order'], 'idx_categories_active_sort');
        $this->addIndexIfMissing('categories', ['parent_id', 'is_active', 'sort_order'], 'idx_categories_parent_active_sort');

        // 3. products: catalog sorting (best-selling, top-rated, on-sale), inventory alerts, soft-delete listings
        $this->addIndexIfMissing('products', ['is_active', 'sales_count'], 'idx_products_active_sales');
        $this->addIndexIfMissing('products', ['is_active', 'average_rating', 'reviews_count'], 'idx_products_active_rating');
        $this->addIndexIfMissing('products', ['track_stock', 'stock_quantity'], 'idx_products_stock_tracking');
        $this->addIndexIfMissing('products', ['is_active', 'sale_price'], 'idx_products_active_sale_price');
        $this->addIndexIfMissing('products', ['deleted_at', 'is_active', 'created_at'], 'idx_products_deleted_active_created');

        // 4. product_images & product_specifications: eager-loaded ordering
        $this->addIndexIfMissing('product_images', ['product_id', 'is_primary', 'sort_order'], 'idx_product_images_primary_sort');
        $this->addIndexIfMissing('product_specifications', ['product_id', 'sort_order'], 'idx_product_specs_sort');

        // 5. orders: reports date ranges, customer orders listing, payment method filters, coupon ROI
        $this->addIndexIfMissing('orders', ['created_at', 'status'], 'idx_orders_created_status');
        $this->addIndexIfMissing('orders', ['user_id', 'created_at'], 'idx_orders_user_created');
        $this->addIndexIfMissing('orders', ['payment_method', 'payment_status'], 'idx_orders_payment_method_status');
        $this->addIndexIfMissing('orders', ['coupon_code', 'created_at'], 'idx_orders_coupon_created');

        // 6. order_items: top-selling products aggregation & order item counts
        $this->addIndexIfMissing('order_items', ['order_id', 'product_id'], 'idx_order_items_order_product');

        // 7. order_messages: unread customer messages badge on Admin Dashboard
        $this->addIndexIfMissing('order_messages', ['sender_type', 'is_read'], 'idx_order_messages_sender_read');

        // 8. reviews: home testimonials carousel & product page approved reviews
        $this->addIndexIfMissing('reviews', ['is_approved', 'is_featured_testimonial', 'created_at'], 'idx_reviews_approved_featured');
        $this->addIndexIfMissing('reviews', ['product_id', 'is_approved', 'created_at'], 'idx_reviews_product_approved_created');

        // 9. coupons: active validity window lookup
        $this->addIndexIfMissing('coupons', ['is_active', 'starts_at', 'ends_at'], 'idx_coupons_active_window');

        // 10. bank_transfers: admin review queue & order lookup
        $this->addIndexIfMissing('bank_transfers', ['status', 'created_at'], 'idx_bank_transfers_status_created');
        $this->addIndexIfMissing('bank_transfers', ['order_id', 'status'], 'idx_bank_transfers_order_status');

        // 11. admin_activity_logs: audit log filtering by admin & HTTP method
        $this->addIndexIfMissing('admin_activity_logs', ['user_id', 'created_at'], 'idx_audit_logs_user_created');
        $this->addIndexIfMissing('admin_activity_logs', ['method', 'created_at'], 'idx_audit_logs_method_created');

        // 12. site_visits: traffic analytics breakdown by date + device / path
        $this->addIndexIfMissing('site_visits', ['visited_at', 'device_type'], 'idx_site_visits_date_device');
        $this->addIndexIfMissing('site_visits', ['visited_at', 'path'], 'idx_site_visits_date_path');
    }

    public function down(): void
    {
        $this->dropIndexIfExists('site_visits', 'idx_site_visits_date_path');
        $this->dropIndexIfExists('site_visits', 'idx_site_visits_date_device');
        $this->dropIndexIfExists('admin_activity_logs', 'idx_audit_logs_method_created');
        $this->dropIndexIfExists('admin_activity_logs', 'idx_audit_logs_user_created');
        $this->dropIndexIfExists('bank_transfers', 'idx_bank_transfers_order_status');
        $this->dropIndexIfExists('bank_transfers', 'idx_bank_transfers_status_created');
        $this->dropIndexIfExists('coupons', 'idx_coupons_active_window');
        $this->dropIndexIfExists('reviews', 'idx_reviews_product_approved_created');
        $this->dropIndexIfExists('reviews', 'idx_reviews_approved_featured');
        $this->dropIndexIfExists('order_messages', 'idx_order_messages_sender_read');
        $this->dropIndexIfExists('order_items', 'idx_order_items_order_product');
        $this->dropIndexIfExists('orders', 'idx_orders_coupon_created');
        $this->dropIndexIfExists('orders', 'idx_orders_payment_method_status');
        $this->dropIndexIfExists('orders', 'idx_orders_user_created');
        $this->dropIndexIfExists('orders', 'idx_orders_created_status');
        $this->dropIndexIfExists('product_specifications', 'idx_product_specs_sort');
        $this->dropIndexIfExists('product_images', 'idx_product_images_primary_sort');
        $this->dropIndexIfExists('products', 'idx_products_deleted_active_created');
        $this->dropIndexIfExists('products', 'idx_products_active_sale_price');
        $this->dropIndexIfExists('products', 'idx_products_stock_tracking');
        $this->dropIndexIfExists('products', 'idx_products_active_rating');
        $this->dropIndexIfExists('products', 'idx_products_active_sales');
        $this->dropIndexIfExists('categories', 'idx_categories_parent_active_sort');
        $this->dropIndexIfExists('categories', 'idx_categories_active_sort');
        $this->dropIndexIfExists('users', 'idx_users_last_login');
        $this->dropIndexIfExists('users', 'idx_users_phone');
        $this->dropIndexIfExists('users', 'idx_users_role_active_created');
    }
};
