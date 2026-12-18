<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Attribute;
use App\Models\AttributeValue;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AttributeController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'type' => ['required', 'in:text,color,size'],
        ]);

        $slug = Str::slug($validated['name']) ?: 'attr-' . Str::random(5);
        if (Attribute::where('slug', $slug)->exists()) {
            $slug .= '-' . Str::lower(Str::random(4));
        }

        Attribute::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'type' => $validated['type'],
        ]);

        return back()->with('success', 'تمت إضافة الخاصية بنجاح.');
    }

    public function storeValue(Request $request, Attribute $attribute): RedirectResponse
    {
        $validated = $request->validate([
            'value' => ['required', 'string', 'max:120'],
            'color_hex' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
        ]);

        $attribute->values()->create([
            'value' => $validated['value'],
            'color_hex' => $validated['color_hex'] ?? null,
            'sort_order' => $attribute->values()->count(),
        ]);

        return back()->with('success', 'تمت إضافة قيمة الخاصية بنجاح.');
    }

    public function destroy(Attribute $attribute): RedirectResponse
    {
        $attribute->delete();
        return back()->with('success', 'تم حذف الخاصية بنجاح.');
    }

    public function destroyValue(AttributeValue $attributeValue): RedirectResponse
    {
        $attributeValue->delete();
        return back()->with('success', 'تم حذف القيمة بنجاح.');
    }
}
