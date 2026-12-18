<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Mail\SystemNotificationMail;
use App\Models\ContactMessage;
use App\Services\Mail\DynamicMailConfigurator;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ContactMessageController extends Controller
{
    public function __construct(
        private readonly StoreSettingsService $settings,
        private readonly DynamicMailConfigurator $mailConfigurator
    ) {
    }

    public function index(Request $request): Response
    {
        $search = trim((string) $request->input('search', ''));
        $status = $request->input('status');

        $messages = ContactMessage::query()
            ->with(['replier:id,name'])
            ->when($search !== '', fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('subject', 'like', "%{$search}%")
                    ->orWhere('message', 'like', "%{$search}%");
            }))
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $counts = ContactMessage::query()
            ->selectRaw("
                COUNT(*) as total,
                SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new_count,
                SUM(CASE WHEN status = 'replied' THEN 1 ELSE 0 END) as replied_count,
                SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as closed_count
            ")
            ->first();

        return Inertia::render('Admin/Messages/Index', [
            'messages' => $messages,
            'stats' => [
                'total' => (int) ($counts->total ?? 0),
                'new' => (int) ($counts->new_count ?? 0),
                'replied' => (int) ($counts->replied_count ?? 0),
                'closed' => (int) ($counts->closed_count ?? 0),
            ],
            'filters' => $request->only(['search', 'status']),
            'mailConfigured' => $this->mailConfigurator->isConfigured(),
        ]);
    }

    public function reply(Request $request, ContactMessage $contactMessage): RedirectResponse
    {
        $validated = $request->validate([
            'admin_reply' => ['required', 'string', 'max:4000'],
            'status' => ['nullable', 'in:in_progress,replied,closed'],
        ], [
            'admin_reply.required' => 'يرجى كتابة نص الرد.',
        ]);

        $contactMessage->update([
            'admin_reply' => $validated['admin_reply'],
            'status' => $validated['status'] ?? 'replied',
            'replied_by' => $request->user()->id,
            'replied_at' => now(),
        ]);

        $emailed = false;
        try {
            if ($this->mailConfigurator->apply()) {
                $storeName = (string) $this->settings->get('store_name', 'أويل برو | OilPro');
                Mail::to($contactMessage->email)->send(new SystemNotificationMail(
                    subjectText: "رد على رسالتك: {$contactMessage->subject} — {$storeName}",
                    titleText: "رد من فريق {$storeName}",
                    bodyText: "مرحباً {$contactMessage->name}،\n\n{$validated['admin_reply']}",
                    actionUrl: route('contact.index'),
                    storeName: $storeName,
                ));
                $emailed = true;
            }
        } catch (Throwable $e) {
            Log::error('ContactMessage reply email failed', ['id' => $contactMessage->id, 'error' => $e->getMessage()]);
        }

        return back()->with(
            'success',
            $emailed
                ? 'تم حفظ الرد وإرساله إلى بريد المرسل بنجاح.'
                : 'تم حفظ الرد بنجاح (فعّل SMTP في الإعدادات لإرسال الردود بالبريد تلقائياً).'
        );
    }

    public function destroy(ContactMessage $contactMessage): RedirectResponse
    {
        $contactMessage->delete();

        return back()->with('info', 'تم حذف الرسالة بنجاح.');
    }
}
