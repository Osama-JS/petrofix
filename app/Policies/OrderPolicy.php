<?php

namespace App\Policies;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\User;

class OrderPolicy
{
    public function view(User $user, Order $order): bool
    {
        return (int) $order->user_id === (int) $user->id
            || ($user->isAdmin() && $user->hasPermission('manage_orders'));
    }

    public function cancel(User $user, Order $order): bool
    {
        return ((int) $order->user_id === (int) $user->id || ($user->isAdmin() && $user->hasPermission('manage_orders')))
            && in_array($order->status, [OrderStatus::Pending, OrderStatus::Confirmed], true);
    }
}
