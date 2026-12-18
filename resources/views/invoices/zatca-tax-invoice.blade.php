<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{{ $isTaxInvoice ? 'فاتورة ضريبية مبسطة' : 'فاتورة مبيعات' }} — {{ $order->order_number }}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet" />
    <script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js"></script>
    <style>
        * { box-sizing: border-box; }
        body {
            margin: 0;
            padding: 24px;
            background: #F1F5F9;
            color: #0F172A;
            font-family: 'Tajawal', Tahoma, Arial, sans-serif;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }
        .toolbar {
            max-width: 820px;
            margin: 0 auto 16px auto;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }
        .btn {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            border: none;
            border-radius: 10px;
            padding: 10px 20px;
            font-family: inherit;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
            text-decoration: none;
        }
        .btn-primary { background: {{ $themePrimary ?? '#AC2424' }}; color: #FFFFFF; }
        .btn-outline { background: #FFFFFF; color: #0F172A; border: 1px solid #CBD5E1; }
        .sheet {
            max-width: 820px;
            margin: 0 auto;
            background: #FFFFFF;
            border: 1px solid #E2E8F0;
            border-radius: 14px;
            overflow: hidden;
        }
        .header {
            background: {{ $themeSecondary ?? '#18181B' }};
            color: #FFFFFF;
            padding: 24px 28px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
        }
        .brand-row {
            display: flex;
            align-items: center;
            gap: 16px;
        }
        .brand-logo {
            width: 68px;
            height: 68px;
            object-fit: contain;
            flex-shrink: 0;
        }
        .header h1 { margin: 0 0 4px 0; font-size: 22px; font-weight: 800; }
        .header .sub { font-size: 12px; opacity: 0.82; }
        .badge-tax {
            display: inline-block;
            background: {{ $themePrimary ?? '#AC2424' }};
            color: #FFFFFF;
            font-size: 12px;
            font-weight: 800;
            padding: 5px 12px;
            border-radius: 8px;
            margin-bottom: 8px;
        }
        .body { padding: 26px 28px; }
        .meta-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
            margin-bottom: 22px;
        }
        .box {
            border: 1px solid #E2E8F0;
            border-radius: 10px;
            padding: 14px 16px;
            background: #F8FAFC;
            font-size: 12.5px;
            line-height: 1.8;
        }
        .box h3 {
            margin: 0 0 8px 0;
            font-size: 13px;
            font-weight: 800;
            color: {{ $themePrimary ?? '#AC2424' }};
            border-bottom: 1px solid #E2E8F0;
            padding-bottom: 6px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 22px;
            font-size: 12.5px;
        }
        th {
            background: #0F172A;
            color: #FFFFFF;
            padding: 10px 12px;
            text-align: right;
            font-weight: 700;
        }
        td {
            padding: 10px 12px;
            border-bottom: 1px solid #E2E8F0;
        }
        .num { text-align: left; font-variant-numeric: tabular-nums; direction: ltr; }
        .summary-row {
            display: grid;
            grid-template-columns: 1fr 290px;
            gap: 20px;
            align-items: start;
        }
        .qr-card {
            border: 1px solid #E2E8F0;
            border-radius: 12px;
            padding: 16px;
            display: flex;
            align-items: center;
            gap: 16px;
            background: #F8FAFC;
        }
        .qr-box {
            width: 132px;
            height: 132px;
            flex-shrink: 0;
            background: #FFFFFF;
            border: 1px solid #CBD5E1;
            border-radius: 10px;
            padding: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .qr-box svg { width: 100%; height: 100%; display: block; }
        .totals {
            border: 1px solid #E2E8F0;
            border-radius: 12px;
            padding: 14px 16px;
            font-size: 13px;
        }
        .totals .line {
            display: flex;
            justify-content: space-between;
            padding: 6px 0;
            border-bottom: 1px dashed #E2E8F0;
        }
        .totals .line:last-child {
            border-bottom: none;
            padding-top: 10px;
            font-size: 16px;
            font-weight: 800;
            color: {{ $themePrimary ?? '#AC2424' }};
        }
        .sar-svg {
            display: inline-block;
            height: 0.95em;
            width: auto;
            vertical-align: -0.1em;
            fill: currentColor;
            margin-inline-start: 3px;
        }
        .footer {
            border-top: 1px solid #E2E8F0;
            background: #F8FAFC;
            padding: 14px 28px;
            font-size: 11px;
            color: #64748B;
            display: flex;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 8px;
        }
        @page { size: A4; margin: 10mm; }
        @media print {
            body { background: #FFFFFF; padding: 0; }
            .no-print { display: none !important; }
            .sheet { border: none; border-radius: 0; max-width: 100%; }
        }
    </style>
</head>
<body>
    @php
        $sarGlyph = '<svg class="sar-svg" viewBox="0 0 1124.14 1256.39" xmlns="http://www.w3.org/2000/svg"><path d="M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z"/><path d="M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z"/></svg>';
    @endphp

    <div class="toolbar no-print">
        <a href="javascript:history.back()" class="btn btn-outline">← العودة</a>
        <button type="button" onclick="window.print()" class="btn btn-primary">
            طباعة / حفظ كملف PDF
        </button>
    </div>

    <div class="sheet">
        <div class="header">
            <div class="brand-row">
                @if(!empty($storeLogo))
                    <img
                        src="{{ asset('storage/' . ltrim($storeLogo, '/')) }}"
                        alt="{{ $storeName }}"
                        class="brand-logo"
                    />
                @endif
                <div>
                    <span class="badge-tax">
                        {{ $isTaxInvoice ? 'فاتورة ضريبية مبسطة | Simplified Tax Invoice' : 'فاتورة مبيعات | Sales Invoice' }}
                    </span>
                    <h1>{{ $legalName ?? $storeName }}</h1>
                    @if(($legalName ?? $storeName) !== $storeName)
                        <div class="sub">{{ $storeName }}</div>
                    @endif
                    <div class="sub">{{ $storeAddress }}</div>
                    @if($storePhone)
                        <div class="sub">الهاتف: {{ $storePhone }} @if($storeEmail) — {{ $storeEmail }} @endif</div>
                    @endif
                </div>
            </div>
            <div style="text-align:left;">
                <div style="font-size:12px;opacity:0.8;">رقم الفاتورة / Invoice #</div>
                <div style="font-size:18px;font-weight:800;font-family:monospace;">{{ $order->order_number }}</div>
                <div style="font-size:11.5px;opacity:0.85;margin-top:6px;">
                    تاريخ الإصدار: {{ $order->created_at?->format('Y-m-d H:i') }}
                </div>
                @if($isTaxInvoice && $vatNumber)
                    <div style="font-size:11.5px;opacity:0.85;">
                        الرقم الضريبي (VAT): <span style="font-family:monospace;">{{ $vatNumber }}</span>
                    </div>
                @endif
                @if($crNumber)
                    <div style="font-size:11.5px;opacity:0.85;">
                        السجل التجاري (CR): <span style="font-family:monospace;">{{ $crNumber }}</span>
                    </div>
                @endif
            </div>
        </div>

        <div class="body">
            @php
                $pmVal = is_object($order->payment_method) ? $order->payment_method->value : (string) $order->payment_method;
                $psVal = is_object($order->payment_status) ? $order->payment_status->value : (string) $order->payment_status;
                $stVal = is_object($order->status) ? $order->status->value : (string) $order->status;
                $pmLabels = [
                    'cod' => 'الدفع عند الاستلام (COD)',
                    'bank_transfer' => 'تحويل بنكي',
                    'hyperpay' => 'بطاقة إلكترونية (مدى / فيزا / ماستركارد)',
                    'tamara' => 'تمارا (تقسيط)',
                    'tabby' => 'تابي (تقسيط)',
                ];
                $psLabels = [
                    'pending' => 'بانتظار الدفع',
                    'authorized' => 'مفوّض',
                    'paid' => 'مدفوع',
                    'failed' => 'فشل الدفع',
                    'refunded' => 'مسترد',
                ];
                $stLabels = [
                    'pending' => 'قيد الانتظار',
                    'confirmed' => 'مؤكد',
                    'processing' => 'قيد التجهيز',
                    'out_for_delivery' => 'خرج للتوصيل',
                    'delivered' => 'تم التسليم',
                    'returned' => 'مسترجع',
                ];
            @endphp
            <div class="meta-grid">
                <div class="box">
                    <h3>بيانات العميل (Customer)</h3>
                    <div><strong>الاسم:</strong> {{ $order->shipping_address_json['recipient_name'] ?? $order->user?->name }}</div>
                    <div><strong>الجوال:</strong> <span dir="ltr">{{ $order->shipping_address_json['phone'] ?? $order->user?->phone ?? '—' }}</span></div>
                    <div><strong>العنوان:</strong> {{ ($order->shipping_address_json['city'] ?? '') . ' ' . ($order->shipping_address_json['district'] ?? '') . ' — ' . ($order->shipping_address_json['street'] ?? '') }}</div>
                </div>
                <div class="box">
                    <h3>تفاصيل الدفع والطلب (Order Info)</h3>
                    <div><strong>طريقة الدفع:</strong> {{ $pmLabels[$pmVal] ?? strtoupper($pmVal) }}</div>
                    <div><strong>حالة الدفع:</strong> {{ $psLabels[$psVal] ?? $psVal }}</div>
                    <div><strong>حالة الطلب:</strong> {{ $stLabels[$stVal] ?? $stVal }}</div>
                </div>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>#</th>
                        <th>المنتج / الصنف</th>
                        <th>الكمية</th>
                        <th class="num">سعر الوحدة</th>
                        <th class="num">الإجمالي</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($order->items as $idx => $item)
                        <tr>
                            <td>{{ $idx + 1 }}</td>
                            <td>
                                <strong>{{ $item->product_name }}</strong>
                                @if($item->variant_name)
                                    <div style="font-size:11px;color:#64748B;">{{ $item->variant_name }}</div>
                                @endif
                            </td>
                            <td>{{ $item->quantity }}</td>
                            <td class="num">{{ number_format((float) $item->unit_price, 2) }} {!! $sarGlyph !!}</td>
                            <td class="num"><strong>{{ number_format((float) $item->total_price, 2) }}</strong> {!! $sarGlyph !!}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>

            <div class="summary-row">
                @if($isTaxInvoice && $zatcaBase64)
                    <div class="qr-card">
                        <div class="qr-box" id="zatca-qr"></div>
                        <div style="font-size:11.5px;line-height:1.7;">
                            <div style="font-weight:800;font-size:13px;color:#0F172A;margin-bottom:4px;">
                                رمز الفاتورة الإلكترونية (ZATCA QR)
                            </div>
                            <div style="color:#475569;">
                                متوافق مع متطلبات هيئة الزكاة والضريبة والجمارك ووزارة التجارة السعودية (TLV Base64 — المرحلة الأولى).
                            </div>
                            <div style="margin-top:6px;font-size:10px;color:#64748B;word-break:break-all;font-family:monospace;">
                                {{ \Illuminate\Support\Str::limit($zatcaBase64, 48) }}
                            </div>
                        </div>
                    </div>
                @else
                    <div class="qr-card">
                        <div style="font-size:11.5px;line-height:1.8;">
                            <div style="font-weight:800;font-size:13px;color:#0F172A;margin-bottom:4px;">
                                فاتورة مبيعات إلكترونية (غير خاضعة لضريبة القيمة المضافة)
                            </div>
                            <div style="color:#475569;">
                                هذه الفاتورة صادرة بدون ضريبة قيمة مضافة وفق إعدادات الضريبة المعتمدة في المتجر.
                            </div>
                            @if(!empty($taxInvoiceNotes))
                                <div style="margin-top:6px;color:#334155;">{{ $taxInvoiceNotes }}</div>
                            @endif
                        </div>
                    </div>
                @endif

                <div class="totals">
                    <div class="line">
                        <span>المجموع الفرعي</span>
                        <span class="num">{{ number_format((float) $order->subtotal, 2) }} {!! $sarGlyph !!}</span>
                    </div>
                    @if((float) $order->discount_amount > 0)
                        <div class="line" style="color:#15803D;">
                            <span>الخصم</span>
                            <span class="num">- {{ number_format((float) $order->discount_amount, 2) }} {!! $sarGlyph !!}</span>
                        </div>
                    @endif
                    @if($isTaxInvoice)
                        <div class="line">
                            <span>
                                ضريبة القيمة المضافة ({{ $vatRate }}%{{ !empty($taxIncludedInPrice) ? ' - مشمولة' : '' }})
                            </span>
                            <span class="num">{{ number_format((float) $order->tax_amount, 2) }} {!! $sarGlyph !!}</span>
                        </div>
                    @endif
                    <div class="line">
                        <span>الشحن والتوصيل</span>
                        <span class="num">
                            @if((float) $order->shipping_cost == 0) مجاني @else {{ number_format((float) $order->shipping_cost, 2) }} {!! $sarGlyph !!} @endif
                        </span>
                    </div>
                    <div class="line">
                        <span>{{ $isTaxInvoice ? 'الإجمالي شامل الضريبة' : 'الإجمالي النهائي' }}</span>
                        <span class="num">{{ number_format((float) $order->total, 2) }} {!! $sarGlyph !!}</span>
                    </div>
                </div>
            </div>

            @if($isTaxInvoice && !empty($taxInvoiceNotes))
                <div class="box" style="margin-top:16px;">
                    <strong>ملاحظات وشروط الفاتورة:</strong> {{ $taxInvoiceNotes }}
                </div>
            @endif
        </div>

        <div class="footer">
            <span>شكراً لتسوقك من {{ $storeName }} — جميع منتجاتنا أصلية ومختومة 100%</span>
            <span>فاتورة إلكترونية صادرة آلياً ولا تحتاج إلى ختم أو توقيع</span>
        </div>
    </div>

    <script>
        (function () {
            var payload = @json($zatcaBase64);
            var container = document.getElementById('zatca-qr');
            if (payload && typeof qrcode !== 'undefined' && container) {
                var qr = qrcode(0, 'M');
                qr.addData(payload);
                qr.make();
                container.innerHTML = qr.createSvgTag({ scalable: true, margin: 0 });
            }
            @if($autoPrint)
                window.addEventListener('load', function () {
                    setTimeout(function () { window.print(); }, 450);
                });
            @endif
        })();
    </script>
</body>
</html>
