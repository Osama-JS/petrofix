<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WholesaleRequest extends Model
{
    protected $fillable = [
        'reference_code',
        'company_name',
        'business_type',
        'contact_name',
        'phone',
        'email',
        'city',
        'cr_number',
        'estimated_monthly_volume',
        'products_needed',
        'status',
        'admin_notes',
    ];
}
