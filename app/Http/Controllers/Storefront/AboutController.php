<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\AboutSection;
use App\Models\Branch;
use App\Models\Category;
use App\Models\Product;
use App\Services\Settings\StoreSettingsService;
use Inertia\Inertia;
use Inertia\Response;

class AboutController extends Controller
{
    public function __construct(private readonly StoreSettingsService $settings)
    {
    }

    public function index(): Response
    {
        $sections = AboutSection::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        $showCategories = (bool) $this->settings->get('about_show_categories', true);

        $categories = $showCategories
            ? Category::query()
                ->where('is_active', true)
                ->withCount(['products' => fn ($q) => $q->where('is_active', true)])
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get(['id', 'name', 'slug', 'description', 'image'])
            : collect();

        return Inertia::render('Storefront/About', [
            'aboutHeader' => [
                'title_ar' => $this->settings->get('about_hero_title_ar', 'من نحن'),
                'title_en' => $this->settings->get('about_hero_title_en', 'About Us'),
                'subtitle_ar' => $this->settings->get(
                    'about_hero_subtitle_ar',
                    'تعرف على قصتنا، رؤيتنا، والتزامنا بتقديم أفضل تجربة تسوق إلكتروني.'
                ),
                'subtitle_en' => $this->settings->get(
                    'about_hero_subtitle_en',
                    'Discover our story, our vision, and our commitment to delivering the finest online shopping experience.'
                ),
                'show_categories' => $showCategories,
                'categories_title_ar' => $this->settings->get('about_categories_title_ar', 'أقسام المتجر'),
                'categories_title_en' => $this->settings->get('about_categories_title_en', 'Our Store Categories'),
            ],
            'sections' => $sections,
            'categories' => $categories,
            'highlights' => [
                'products_count' => Product::where('is_active', true)->count(),
                'categories_count' => Category::where('is_active', true)->count(),
                'branches_count' => Branch::where('is_active', true)->count(),
            ],
        ]);
    }
}
