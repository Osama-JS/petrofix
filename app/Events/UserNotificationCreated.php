<?php

namespace App\Events;

use App\Models\UserNotification;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class UserNotificationCreated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public array $notification;

    public int $userId;

    public function __construct(UserNotification $notification)
    {
        $this->userId = (int) $notification->user_id;
        $this->notification = [
            'id' => $notification->id,
            'category' => $notification->category,
            'event_key' => $notification->event_key,
            'title_ar' => $notification->title_ar,
            'title_en' => $notification->title_en,
            'body_ar' => $notification->body_ar,
            'body_en' => $notification->body_en,
            'action_url' => $notification->action_url,
            'send_browser' => (bool) $notification->send_browser,
            'read_at' => $notification->read_at?->toIso8601String(),
            'created_at' => $notification->created_at?->toIso8601String(),
        ];
    }

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel("user.{$this->userId}"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'notification.created';
    }
}
