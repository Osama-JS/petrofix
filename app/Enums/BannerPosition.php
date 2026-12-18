<?php

namespace App\Enums;

enum BannerPosition: string
{
    case TopBar = 'top_bar';
    case HeroSlider = 'hero_slider';
    case MidPromo = 'mid_promo';
    case Sidebar = 'sidebar';
    case Popup = 'popup';

    public function label(): string
    {
        return match ($this) {
            self::TopBar => 'الشريط الإعلاني العلوي',
            self::HeroSlider => 'السلايدر الرئيسي',
            self::MidPromo => 'بنر ترويجي وسطي',
            self::Sidebar => 'بنر جانبي',
            self::Popup => 'إعلان منبثق',
        };
    }
}
