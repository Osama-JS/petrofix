<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Cart;
use App\Models\Product;
use App\Models\User;
use App\Models\VehicleFitment;
use App\Models\VehicleMake;
use App\Models\VehicleModel;
use App\Services\Orders\CheckoutService;
use Database\Seeders\VehicleBundlesSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VehicleBundleFinderTest extends TestCase
{
    use RefreshDatabase;

    public function test_acceptance_two_engines_same_year_switch_and_bundle_to_order_match(): void
    {
        $this->seed(VehicleBundlesSeeder::class);

        $camry = VehicleModel::where('slug', 'camry')->firstOrFail();

        // 1. Page & cascading years load cleanly
        $this->get('/vehicles')->assertOk();
        $yearsRes = $this->getJson("/vehicles/years?model_id={$camry->id}");
        $yearsRes->assertOk();
        $this->assertContains(2024, $yearsRes->json('years'));

        // 2. Query Camry 2024 -> returns 2 distinct engines requiring engine selection
        $fitmentsRes = $this->getJson("/vehicles/fitments?model_id={$camry->id}&year=2024");
        $fitmentsRes->assertOk();
        $fitmentsRes->assertJsonPath('requires_engine_selection', true);
        $list = $fitmentsRes->json('fitments');
        $this->assertCount(2, $list);

        $eng4 = collect($list)->firstWhere('oil_viscosity', '0W-20');
        $engV6 = collect($list)->firstWhere('oil_viscosity', '5W-30');

        // Verify ceil() calculation: 4.3L / 1L = 5 bottles, 5.4L / 1L = 6 bottles
        $this->assertEquals(4.3, $eng4['oil_capacity_liters']);
        $this->assertEquals(5, $eng4['oil_bottles_count']);
        $this->assertEquals(5.4, $engV6['oil_capacity_liters']);
        $this->assertEquals(6, $engV6['oil_bottles_count']);

        // Verify distinct SKUs between 4-cyl and V6
        $oilFilter4Sku = collect($eng4['items'])->firstWhere('role', 'oil_filter')['sku'];
        $oilFilterV6Sku = collect($engV6['items'])->firstWhere('role', 'oil_filter')['sku'];
        $this->assertNotEquals($oilFilter4Sku, $oilFilterV6Sku);

        // 3. Add 4-cyl bundle to cart as authenticated customer and verify exact SKUs, qty, price & vehicle metadata
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        $addRes = $this->actingAs($customer)->postJson('/vehicles/add-bundle', [
            'fitment_id' => $eng4['id'],
            'year' => 2024,
        ]);
        $addRes->assertOk()->assertJsonPath('success', true);
        // 5 oil bottles + 1 oil filter + 1 air filter + 1 cabin filter = 8 total items
        $addRes->assertJsonPath('cartCount', 8);

        $cart = Cart::where('user_id', $customer->id)->with('items.product')->firstOrFail();
        $this->assertCount(4, $cart->items);

        $cartOilItem = $cart->items->first(fn ($i) => $i->product->sku === 'PFX-OIL-0W20-1L');
        $this->assertNotNull($cartOilItem);
        $this->assertEquals(5, $cartOilItem->quantity);
        $this->assertStringContainsString('كامري 2024', $cartOilItem->bundle_meta['vehicle_label']);

        // 4. Complete checkout and confirm Order items carry exact SKUs, quantities, prices, and selected vehicle
        $order = app(CheckoutService::class)->placeOrder(
            $customer,
            $cart,
            ['name' => 'عميل بتروفكس', 'phone' => '0551234567', 'city' => 'الرياض', 'address' => 'طريق المدينة'],
            'cod',
            null
        );

        $order->load('items');
        $this->assertCount(4, $order->items);
        $orderOil = $order->items->firstWhere('sku', 'PFX-OIL-0W20-1L');
        $this->assertEquals(5, $orderOil->quantity);
        $this->assertStringContainsString('كامري 2024', $orderOil->bundle_meta['vehicle_label']);
        $this->assertEquals((float) $eng4['bundle_total'], (float) $order->subtotal);
    }

    public function test_bundle_is_blocked_when_stock_is_below_required_bottles_and_unverified_bundle_not_ready(): void
    {
        $this->seed(VehicleBundlesSeeder::class);

        $camry = VehicleModel::where('slug', 'camry')->firstOrFail();
        $fitment = VehicleFitment::where('vehicle_model_id', $camry->id)
            ->where('oil_viscosity', '0W-20')
            ->firstOrFail();

        // Set oil stock to 4 when bundle requires 5 bottles -> MUST be unpurchasable!
        Product::where('sku', 'PFX-OIL-0W20-1L')->update(['stock_quantity' => 4]);

        $res = $this->getJson("/vehicles/fitments?model_id={$camry->id}&year=2024");
        $eng4 = collect($res->json('fitments'))->firstWhere('id', $fitment->id);
        $this->assertFalse($eng4['is_purchasable']);
        $this->assertNotEmpty($eng4['out_of_stock_items']);

        $this->postJson('/vehicles/add-bundle', ['fitment_id' => $fitment->id, 'year' => 2024])
            ->assertStatus(422);

        // Unverified fitment -> is_ready MUST be false (triggers "contact us" message)
        $fitment->update(['is_verified' => false]);
        $res2 = $this->getJson("/vehicles/fitments?model_id={$camry->id}&year=2024");
        $eng4Draft = collect($res2->json('fitments'))->firstWhere('id', $fitment->id);
        $this->assertFalse($eng4Draft['is_ready']);
    }

    public function test_admin_vehicles_panel_and_rbac_permission_work(): void
    {
        $superAdmin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $limitedStaff = User::factory()->create(['role' => UserRole::Staff, 'permissions' => ['manage_orders'], 'is_active' => true]);

        $this->actingAs($limitedStaff)->get('/admin/vehicles')->assertForbidden();
        $this->actingAs($superAdmin)->get('/admin/vehicles')->assertOk();
    }

    public function test_quick_description_parser_matches_and_stops_at_last_known_branch(): void
    {
        $this->seed(\Database\Seeders\VehicleBundlesSeeder::class);

        // 1. Complete Arabic description with Arabic-Indic numerals -> full match (Camry 2022 V6)
        $resFull = $this->postJson('/vehicles/parse-description', ['description' => 'كامري ٢٠٢٢ ٦ سلندر'])
            ->assertOk()
            ->assertJsonPath('stopped_at', 'complete');
        $this->assertNotNull($resFull->json('make_id'));
        $this->assertNotNull($resFull->json('model_id'));
        $this->assertEquals(2022, $resFull->json('year'));
        $this->assertNotNull($resFull->json('fitment_id'));

        // 2. Partial description without engine (Camry has 2 engines in 2022) -> stops at Year
        $this->postJson('/vehicles/parse-description', ['description' => 'تويوتا كامري 2022'])
            ->assertOk()
            ->assertJsonPath('stopped_at', 'year')
            ->assertJsonPath('year', 2022)
            ->assertJsonPath('fitment_id', null);

        // 3. Brand only -> stops at Make
        $this->postJson('/vehicles/parse-description', ['description' => 'تويوتا'])
            ->assertOk()
            ->assertJsonPath('stopped_at', 'make')
            ->assertJsonPath('model_id', null);

        // 4. Unknown description -> stops at none
        $this->postJson('/vehicles/parse-description', ['description' => 'سيارة فضائية غير موجودة'])
            ->assertOk()
            ->assertJsonPath('stopped_at', 'none')
            ->assertJsonPath('make_id', null);
    }

    public function test_admin_makes_models_crud_pagination_and_dynamic_bundle_items(): void
    {
        $this->seed(\Database\Seeders\VehicleBundlesSeeder::class);
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);

        // Pagination & per_page on /admin/vehicles
        $this->actingAs($admin)->get('/admin/vehicles?tab=bundles&per_page=10')->assertOk();
        $this->actingAs($admin)->get('/admin/vehicles?tab=makes')->assertOk();
        $this->actingAs($admin)->get('/admin/vehicles?tab=models&per_page=25')->assertOk();

        // Update a Make and a Model
        $make = VehicleMake::firstOrFail();
        $this->actingAs($admin)
            ->post("/admin/vehicles/makes/{$make->id}", [
                'name_ar' => $make->name_ar,
                'name_en' => $make->name_en,
                'sort_order' => 1,
                'is_active' => true,
            ])
            ->assertRedirect();

        $model = VehicleModel::firstOrFail();
        $this->actingAs($admin)
            ->post("/admin/vehicles/models/{$model->id}", [
                'vehicle_make_id' => $model->vehicle_make_id,
                'name_ar' => $model->name_ar,
                'name_en' => $model->name_en,
                'is_active' => true,
            ])
            ->assertRedirect();

        // Add dynamic extra item (e.g. Spark Plugs x 4) and custom filter qty to a fitment
        $fitment = VehicleFitment::firstOrFail();
        $extraProd = Product::where('sku', 'PFX-OIL-5W30-1L')->firstOrFail();

        $this->actingAs($admin)
            ->post("/admin/vehicles/fitments/{$fitment->id}", [
                'vehicle_model_id' => $fitment->vehicle_model_id,
                'year_from' => $fitment->year_from,
                'year_to' => $fitment->year_to,
                'engine_label_ar' => $fitment->engine_label_ar,
                'oil_product_id' => $fitment->oil_product_id,
                'oil_viscosity' => $fitment->oil_viscosity,
                'oil_spec' => $fitment->oil_spec,
                'oil_capacity_liters' => $fitment->oil_capacity_liters,
                'oil_pack_size_liters' => $fitment->oil_pack_size_liters,
                'oil_filter_product_id' => $fitment->oil_filter_product_id,
                'oil_filter_qty' => 2,
                'air_filter_product_id' => $fitment->air_filter_product_id,
                'air_filter_qty' => 1,
                'cabin_filter_product_id' => $fitment->cabin_filter_product_id,
                'cabin_filter_qty' => 1,
                'extra_items' => [
                    [
                        'label_ar' => 'بواجي المحرك',
                        'label_en' => 'Spark Plugs',
                        'product_id' => $extraProd->id,
                        'quantity' => 4,
                    ],
                ],
                'is_verified' => true,
                'is_active' => true,
            ])
            ->assertRedirect();

        $fitment->refresh();
        $this->assertEquals(2, $fitment->oil_filter_qty);
        $this->assertCount(1, $fitment->extra_items);

        // Verify storefront bundle payload includes the dynamic extra item with qty 4!
        $payload = app(\App\Services\Vehicles\VehicleBundleService::class)->buildBundlePayload($fitment);
        $this->assertCount(5, $payload['items']);
        $extraItem = collect($payload['items'])->firstWhere('role', 'extra_1');
        $this->assertNotNull($extraItem);
        $this->assertEquals(4, $extraItem['required_qty']);
        $this->assertEquals('بواجي المحرك', $extraItem['role_label_ar']);
    }
}
