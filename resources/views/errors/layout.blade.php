<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>@yield('code') — @yield('title')</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700;800&display=swap" rel="stylesheet" />
    <style>
        * { box-sizing: border-box; }
        body {
            margin: 0;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #F8FAFC;
            color: #0F172A;
            font-family: 'Tajawal', Tahoma, Arial, sans-serif;
            padding: 24px;
        }
        .card {
            max-width: 480px;
            width: 100%;
            background: #FFFFFF;
            border: 1px solid #E2E8F0;
            border-radius: 18px;
            padding: 36px 28px;
            text-align: center;
        }
        .code {
            display: inline-block;
            background: #0F172A;
            color: #FFFFFF;
            font-size: 38px;
            font-weight: 800;
            padding: 10px 26px;
            border-radius: 14px;
            font-family: monospace;
            margin-bottom: 18px;
        }
        h1 { margin: 0 0 10px 0; font-size: 20px; font-weight: 800; }
        p { margin: 0 0 24px 0; font-size: 14px; color: #64748B; line-height: 1.75; }
        .actions { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; }
        .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 10px 22px;
            border-radius: 10px;
            font-size: 13px;
            font-weight: 700;
            text-decoration: none;
            cursor: pointer;
            border: 1px solid transparent;
        }
        .btn-primary { background: #B45309; color: #FFFFFF; }
        .btn-outline { background: #FFFFFF; color: #0F172A; border-color: #CBD5E1; }
    </style>
</head>
<body>
    <div class="card">
        <div class="code">@yield('code')</div>
        <h1>@yield('title')</h1>
        <p>@yield('message')</p>
        <div class="actions">
            <a href="{{ url('/') }}" class="btn btn-primary">العودة للصفحة الرئيسية</a>
            <a href="javascript:history.back()" class="btn btn-outline">الرجوع للخلف</a>
        </div>
    </div>
</body>
</html>
