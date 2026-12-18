<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>تقرير إداري — {{ $storeName }}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet" />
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
            max-width: 900px;
            margin: 0 auto 14px auto;
            display: flex;
            justify-content: space-between;
            align-items: center;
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
        .btn-primary { background: #B45309; color: #FFFFFF; }
        .btn-outline { background: #FFFFFF; color: #0F172A; border: 1px solid #CBD5E1; }
        .sheet {
            max-width: 900px;
            margin: 0 auto;
            background: #FFFFFF;
            border: 1px solid #E2E8F0;
            border-radius: 14px;
            overflow: hidden;
        }
        .header {
            background: #0F172A;
            color: #FFFFFF;
            padding: 22px 28px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 16px;
        }
        .header h1 { margin: 0 0 4px 0; font-size: 20px; font-weight: 800; }
        .header p { margin: 0; font-size: 12px; opacity: 0.85; }
        .body { padding: 24px 28px; }
        .kpis {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 12px;
            margin-bottom: 22px;
        }
        .kpi {
            border: 1px solid #E2E8F0;
            border-radius: 10px;
            padding: 12px 14px;
            background: #F8FAFC;
        }
        .kpi .label { font-size: 11px; color: #64748B; }
        .kpi .val { font-size: 18px; font-weight: 800; color: #0F172A; margin-top: 4px; }
        h2 {
            font-size: 15px;
            font-weight: 800;
            margin: 0 0 12px 0;
            padding-bottom: 6px;
            border-bottom: 2px solid #B45309;
            display: inline-block;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
            margin-bottom: 20px;
        }
        th {
            background: #0F172A;
            color: #FFFFFF;
            padding: 9px 10px;
            text-align: right;
            font-weight: 700;
        }
        td {
            padding: 8px 10px;
            border-bottom: 1px solid #E2E8F0;
        }
        .num { direction: ltr; text-align: left; font-variant-numeric: tabular-nums; }
        .footer {
            border-top: 1px solid #E2E8F0;
            background: #F8FAFC;
            padding: 12px 28px;
            font-size: 11px;
            color: #64748B;
            display: flex;
            justify-content: space-between;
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
        $titles = [
            'sales' => 'تقرير المبيعات والإيرادات وضريبة القيمة المضافة',
            'products' => 'تقرير أفضل المنتجات مبيعاً وإيراداً',
            'inventory' => 'تقرير المخزون وتنبيهات إعادة التزويد',
            'customers' => 'تقرير أفضل العملاء ومعدل الاحتفاظ',
            'coupons' => 'تقرير أداء الكوبونات والعروض التسويقية',
        ];
    @endphp

    <div class="toolbar no-print">
        <a href="javascript:window.close()" class="btn btn-outline">إغلاق</a>
        <button type="button" onclick="window.print()" class="btn btn-primary">طباعة / حفظ كملف PDF</button>
    </div>

    <div class="sheet">
        <div class="header">
            <div>
                <h1>{{ $titles[$activeType] ?? 'تقرير إداري' }}</h1>
                <p>{{ $storeName }} — {{ $storeAddress }}</p>
            </div>
            <div style="text-align:left;font-size:12px;">
                <div>الفترة: <strong>{{ $filters['from'] }}</strong> إلى <strong>{{ $filters['to'] }}</strong></div>
                <div style="opacity:0.8;margin-top:4px;">تاريخ الطباعة: {{ now()->format('Y-m-d H:i') }}</div>
            </div>
        </div>

        <div class="body">
            @if($activeType === 'sales')
                <div class="kpis">
                    <div class="kpi"><div class="label">إجمالي المبيعات</div><div class="val">{{ number_format($salesSummary['gross_sales'], 2) }} SAR</div></div>
                    <div class="kpi"><div class="label">عدد الطلبات</div><div class="val">{{ $salesSummary['orders_count'] }}</div></div>
                    <div class="kpi"><div class="label">ضريبة القيمة المضافة</div><div class="val">{{ number_format($salesSummary['vat_collected'], 2) }} SAR</div></div>
                    <div class="kpi"><div class="label">متوسط قيمة الطلب</div><div class="val">{{ number_format($salesSummary['avg_order_value'], 2) }} SAR</div></div>
                </div>
                <h2>التفصيل اليومي للمبيعات</h2>
                <table>
                    <thead>
                        <tr><th>التاريخ</th><th>الطلبات</th><th class="num">الفرعي</th><th class="num">الخصومات</th><th class="num">الضريبة</th><th class="num">الإجمالي</th></tr>
                    </thead>
                    <tbody>
                        @forelse($dailySales as $row)
                            <tr>
                                <td>{{ $row->day }}</td>
                                <td>{{ $row->orders_count }}</td>
                                <td class="num">{{ number_format((float)$row->subtotal, 2) }}</td>
                                <td class="num">{{ number_format((float)$row->discount, 2) }}</td>
                                <td class="num">{{ number_format((float)$row->vat, 2) }}</td>
                                <td class="num"><strong>{{ number_format((float)$row->total, 2) }}</strong></td>
                            </tr>
                        @empty
                            <tr><td colspan="6" style="text-align:center;">لا توجد مبيعات خلال هذه الفترة.</td></tr>
                        @endforelse
                    </tbody>
                </table>
            @elseif($activeType === 'products')
                <h2>أفضل المنتجات مبيعاً خلال الفترة</h2>
                <table>
                    <thead><tr><th>#</th><th>المنتج</th><th>SKU</th><th class="num">الكمية المباعة</th><th class="num">إجمالي الإيراد</th></tr></thead>
                    <tbody>
                        @forelse($topProducts as $idx => $p)
                            <tr>
                                <td>{{ $idx + 1 }}</td>
                                <td><strong>{{ $p->product_name }}</strong></td>
                                <td>{{ $p->sku ?? '—' }}</td>
                                <td class="num">{{ $p->units_sold }}</td>
                                <td class="num"><strong>{{ number_format((float)$p->revenue, 2) }} SAR</strong></td>
                            </tr>
                        @empty
                            <tr><td colspan="5" style="text-align:center;">لا توجد بيانات مبيعات منتجات خلال هذه الفترة.</td></tr>
                        @endforelse
                    </tbody>
                </table>
            @elseif($activeType === 'inventory')
                <div class="kpis">
                    <div class="kpi"><div class="label">إجمالي الأصناف</div><div class="val">{{ $inventoryStats['total_skus'] }}</div></div>
                    <div class="kpi"><div class="label">منخفض المخزون</div><div class="val">{{ $inventoryStats['low_stock'] }}</div></div>
                    <div class="kpi"><div class="label">نفذ من المخزون</div><div class="val">{{ $inventoryStats['out_of_stock'] }}</div></div>
                    <div class="kpi"><div class="label">القيمة التقديرية</div><div class="val">{{ number_format($inventoryStats['stock_valuation'], 2) }} SAR</div></div>
                </div>
                <h2>تفاصيل المخزون وإعادة التزويد</h2>
                <table>
                    <thead><tr><th>المنتج</th><th>القسم</th><th>SKU</th><th class="num">المتوفر</th><th class="num">حد التنبيه</th><th class="num">السعر</th></tr></thead>
                    <tbody>
                        @foreach($inventoryProducts as $p)
                            <tr>
                                <td><strong>{{ $p->name }}</strong></td>
                                <td>{{ $p->category?->name ?? '—' }}</td>
                                <td>{{ $p->sku }}</td>
                                <td class="num"><strong>{{ $p->stock_quantity }}</strong></td>
                                <td class="num">{{ $p->low_stock_threshold }}</td>
                                <td class="num">{{ number_format((float)$p->price, 2) }}</td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            @elseif($activeType === 'customers')
                <div class="kpis">
                    <div class="kpi"><div class="label">إجمالي العملاء</div><div class="val">{{ $customerStats['total_customers'] }}</div></div>
                    <div class="kpi"><div class="label">العملاء المتكررون</div><div class="val">{{ $customerStats['repeat_customers'] }}</div></div>
                    <div class="kpi"><div class="label">نسبة الاحتفاظ</div><div class="val">{{ $customerStats['retention_rate'] }}%</div></div>
                    <div class="kpi"><div class="label">الفترة</div><div class="val" style="font-size:12px;">{{ $filters['from'] }} → {{ $filters['to'] }}</div></div>
                </div>
                <h2>أفضل العملاء حسب حجم المشتريات</h2>
                <table>
                    <thead><tr><th>#</th><th>العميل</th><th>البريد الإلكتروني</th><th class="num">الطلبات</th><th class="num">إجمالي الإنفاق</th></tr></thead>
                    <tbody>
                        @foreach($topCustomers as $idx => $c)
                            <tr>
                                <td>{{ $idx + 1 }}</td>
                                <td><strong>{{ $c->name }}</strong></td>
                                <td>{{ $c->email }}</td>
                                <td class="num">{{ $c->orders_count ?? 0 }}</td>
                                <td class="num"><strong>{{ number_format((float)($c->total_spent ?? 0), 2) }} SAR</strong></td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            @elseif($activeType === 'coupons')
                <h2>أداء الكوبونات والعروض الترويجية</h2>
                <table>
                    <thead><tr><th>الكود</th><th>الخصم</th><th class="num">إجمالي الاستخدام</th><th class="num">طلبات الفترة</th><th class="num">خصم الفترة</th><th class="num">مبيعات الفترة</th></tr></thead>
                    <tbody>
                        @foreach($couponsReport as $cp)
                            <tr>
                                <td><strong>{{ $cp['code'] }}</strong></td>
                                <td>{{ $cp['type'] === 'percent' ? $cp['value'].'%' : $cp['value'].' SAR' }}</td>
                                <td class="num">{{ $cp['used_count'] }}</td>
                                <td class="num">{{ $cp['period_orders'] }}</td>
                                <td class="num">{{ number_format($cp['period_discount'], 2) }}</td>
                                <td class="num"><strong>{{ number_format($cp['period_revenue'], 2) }}</strong></td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            @endif
        </div>

        <div class="footer">
            <span>تقرير صادر من لوحة تحكم {{ $storeName }}</span>
            <span>سري — للاستخدام الإداري</span>
        </div>
    </div>

    @if($autoPrint)
        <script>
            window.addEventListener('load', function () {
                setTimeout(function () { window.print(); }, 400);
            });
        </script>
    @endif
</body>
</html>
