<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use App\Services\Notifications\NotificationService;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LegalAndContactController extends Controller
{
    public function __construct(
        private readonly StoreSettingsService $settings,
        private readonly NotificationService $notifications
    ) {
    }

    public function returnPolicy(): Response
    {
        return Inertia::render('Storefront/PolicyPage', [
            'policyKey' => 'return',
            'titleAr' => 'سياسة الاستبدال والاسترجاع',
            'titleEn' => 'Return & Exchange Policy',
            'contentAr' => (string) $this->settings->get('policy_return_ar', ''),
            'contentEn' => (string) $this->settings->get('policy_return_en', ''),
        ]);
    }

    public function privacyPolicy(): Response
    {
        return Inertia::render('Storefront/PolicyPage', [
            'policyKey' => 'privacy',
            'titleAr' => 'سياسة الخصوصية وحماية البيانات',
            'titleEn' => 'Privacy & Data Protection Policy',
            'contentAr' => (string) $this->settings->get('policy_privacy_ar', ''),
            'contentEn' => (string) $this->settings->get('policy_privacy_en', ''),
        ]);
    }

    public function terms(): Response
    {
        return Inertia::render('Storefront/PolicyPage', [
            'policyKey' => 'terms',
            'titleAr' => 'الشروط والأحكام',
            'titleEn' => 'Terms & Conditions',
            'contentAr' => (string) $this->settings->get('policy_terms_ar', ''),
            'contentEn' => (string) $this->settings->get('policy_terms_en', ''),
        ]);
    }

    public function contact(): Response
    {
        return Inertia::render('Storefront/Contact');
    }

    public function submitContact(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:190'],
            'phone' => ['nullable', 'string', 'max:40'],
            'subject' => ['required', 'string', 'max:200'],
            'message' => ['required', 'string', 'min:10', 'max:4000'],
        ], [
            'name.required' => 'الاسم مطلوب.',
            'email.required' => 'البريد الإلكتروني مطلوب.',
            'subject.required' => 'موضوع الرسالة مطلوب.',
            'message.required' => 'نص الرسالة مطلوب.',
            'message.min' => 'يرجى كتابة تفاصيل كافية (10 أحرف على الأقل).',
        ]);

        $msg = ContactMessage::create([
            'user_id' => $request->user()?->id,
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?: null,
            'subject' => $validated['subject'],
            'message' => $validated['message'],
            'status' => 'new',
        ]);

        $this->notifications->dispatchSystemEvent('contact_message', [
            'category' => 'system',
            'title_ar' => "رسالة تواصل جديدة: {$msg->subject}",
            'title_en' => "New Contact Message: {$msg->subject}",
            'body_ar' => "أرسل {$msg->name} ({$msg->email}) رسالة جديدة عبر صفحة اتصل بنا.",
            'body_en' => "{$msg->name} ({$msg->email}) submitted a new inquiry via Contact Us.",
            'action_url' => route('admin.messages.index', [], false),
        ]);

        return back()->with('success', 'تم استلام رسالتك بنجاح! سيتواصل معك فريق خدمة العملاء في أقرب وقت.');
    }
}
