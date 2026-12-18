<?php

use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function (User $user, int $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('user.{userId}', function (User $user, int $userId) {
    return (int) $user->id === (int) $userId;
});

Broadcast::channel('order.{orderId}', function (User $user, int $orderId) {
    if (! $user->is_active) {
        return false;
    }

    $order = Order::find($orderId);
    if (! $order) {
        return false;
    }

    return (int) $order->user_id === (int) $user->id
        || ($user->isAdmin() && $user->hasPermission('manage_orders'));
});
