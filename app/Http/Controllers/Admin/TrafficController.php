<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\TrafficAnalyticsService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TrafficController extends Controller
{
    public function index(Request $request, TrafficAnalyticsService $service): Response
    {
        $days = (int) $request->integer('days', 30);

        return Inertia::render('Admin/Traffic/Index', $service->getOverview($days));
    }
}
