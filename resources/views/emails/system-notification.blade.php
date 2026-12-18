<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <title>{{ $subjectText }}</title>
</head>
<body style="margin:0;padding:24px;background-color:#F4F5F7;font-family:Tahoma,Arial,sans-serif;color:#0F172A;direction:rtl;text-align:right;">
    <div style="max-width:580px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
        <div style="background-color:#0F172A;color:#FFFFFF;padding:20px 24px;">
            <div style="font-size:18px;font-weight:bold;">{{ $storeName }}</div>
            <div style="font-size:12px;opacity:0.8;margin-top:4px;">إشعار من المتجر</div>
        </div>
        <div style="padding:26px 24px;line-height:1.8;">
            <h2 style="margin:0 0 12px 0;font-size:18px;color:#0F172A;">{{ $titleText }}</h2>
            <p style="margin:0 0 20px 0;font-size:14px;color:#334155;white-space:pre-line;">{{ $bodyText }}</p>

            @if($actionUrl)
                <div style="margin-top:20px;">
                    <a href="{{ str_starts_with($actionUrl, 'http') ? $actionUrl : url($actionUrl) }}"
                       style="display:inline-block;background-color:#B45309;color:#FFFFFF;text-decoration:none;padding:11px 22px;border-radius:10px;font-size:13px;font-weight:bold;">
                        عرض التفاصيل
                    </a>
                </div>
            @endif
        </div>
        <div style="background-color:#F8FAFC;border-top:1px solid #E2E8F0;padding:14px 24px;font-size:11px;color:#64748B;">
            تم إرسال هذا البريد تلقائياً من {{ $storeName }}.
        </div>
    </div>
</body>
</html>
