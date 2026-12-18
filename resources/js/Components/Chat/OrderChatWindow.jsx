import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Check, CheckCheck, FileText, MessageSquare, Paperclip, Send, X } from 'lucide-react';
import { storageUrl } from '@/lib/url';
import { getEcho } from '@/echo';
import { useI18n } from '@/lib/i18n';

export default function OrderChatWindow({ orderId, orderNumber, currentActor = 'customer' }) {
    const { t } = useI18n();
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [text, setText] = useState('');
    const [attachment, setAttachment] = useState(null);
    const [connected, setConnected] = useState(false);
    const endRef = useRef(null);
    const fileInputRef = useRef(null);

    const scrollToBottom = () => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        let mounted = true;

        axios
            .get(route('orders.messages.index', orderId))
            .then((res) => {
                if (!mounted) return;
                setMessages(res.data.messages || []);
                setLoading(false);
                setTimeout(scrollToBottom, 50);
            })
            .catch(() => {
                if (mounted) setLoading(false);
            });

        const echo = getEcho();
        if (echo) {
            const channel = echo.private(`order.${orderId}`);

            channel.subscribed(() => setConnected(true));

            channel.listen('.message.sent', (incoming) => {
                setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
                setTimeout(scrollToBottom, 50);
                if (incoming.sender_type !== currentActor) {
                    axios.post(route('orders.messages.read', orderId)).catch(() => {});
                }
            });

            channel.listen('.messages.read', (evt) => {
                if (evt.read_by !== currentActor) {
                    setMessages((prev) =>
                        prev.map((m) => (m.sender_type === currentActor ? { ...m, is_read: true } : m))
                    );
                }
            });

            return () => {
                mounted = false;
                echo.leave(`order.${orderId}`);
            };
        }

        return () => {
            mounted = false;
        };
    }, [orderId, currentActor]);

    const handleSend = async (e) => {
        e.preventDefault();
        if ((!text.trim() && !attachment) || sending) return;

        setSending(true);
        try {
            const formData = new FormData();
            if (text.trim()) formData.append('message', text.trim());
            if (attachment) formData.append('attachment', attachment);

            const res = await axios.post(route('orders.messages.store', orderId), formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            const created = res.data.message;
            setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
            setText('');
            setAttachment(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
            setTimeout(scrollToBottom, 50);
        } catch (err) {
            toast.error(err?.response?.data?.message || t('تعذر إرسال الرسالة، حاول مجدداً.', 'Failed to send message. Please try again.'));
        } finally {
            setSending(false);
        }
    };

    const isImagePath = (p) => p && /\.(jpg|jpeg|png|webp)$/i.test(p);

    return (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                    <MessageSquare className="h-4 w-4 text-[var(--color-accent)]" />
                    <div>
                        <h3 className="text-sm font-bold">
                            {currentActor === 'admin'
                                ? t(`محادثة العميل — ${orderNumber}`, `Customer Chat — ${orderNumber}`)
                                : t(`تواصل مباشر مع المتجر — ${orderNumber}`, `Live Store Support — ${orderNumber}`)}
                        </h3>
                        <p className="text-[11px] opacity-75">
                            {t('شات حي خاص بهذا الطلب عبر Laravel Reverb', 'Real-time order chat powered by Laravel Reverb')}
                        </p>
                    </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold">
                    <span className={`h-2 w-2 rounded-full ${connected ? 'bg-[#22C55E]' : 'bg-[#F59E0B]'}`} />
                    {connected ? t('متصل مباشرة', 'Connected') : t('جاهز', 'Ready')}
                </span>
            </div>

            {/* Messages Area */}
            <div className="h-80 overflow-y-auto bg-[var(--color-bg)] p-4 space-y-3">
                {loading ? (
                    <div className="flex h-full items-center justify-center text-xs text-[var(--color-text-muted)]">
                        {t('جاري تحميل المحادثة...', 'Loading conversation...')}
                    </div>
                ) : messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center text-xs text-[var(--color-text-muted)]">
                        <MessageSquare className="h-8 w-8 mb-2 opacity-40" />
                        <p className="font-semibold">{t('لا توجد رسائل بعد على هذا الطلب', 'No messages on this order yet')}</p>
                        <p className="mt-1 opacity-80">
                            {t('ابدأ المحادثة الآن للاستفسار عن التوصيل أو تفاصيل الطلب.', 'Start chatting now to ask about delivery or order details.')}
                        </p>
                    </div>
                ) : (
                    messages.map((msg) => {
                        const isMine = msg.sender_type === currentActor;
                        return (
                            <div key={msg.id} className={`flex ${isMine ? 'justify-start' : 'justify-end'}`}>
                                <div
                                    className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-sm border ${
                                        isMine
                                            ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] border-transparent'
                                            : 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border)]'
                                    }`}
                                >
                                    <p className={`text-[10px] font-bold mb-1 ${isMine ? 'opacity-80' : 'text-[var(--color-primary)]'}`}>
                                        {msg.sender_name}
                                    </p>

                                    {msg.attachment_path && (() => {
                                        const secureAttachmentUrl = msg.attachment_url || route('secure-files.order-message', msg.id);
                                        return (
                                            <div className="mb-2">
                                                {isImagePath(msg.attachment_path) ? (
                                                    <a href={secureAttachmentUrl} target="_blank" rel="noopener noreferrer">
                                                        <img
                                                            src={secureAttachmentUrl}
                                                            alt={t('مرفق', 'Attachment')}
                                                            className="max-h-44 rounded-lg border border-black/10 object-cover"
                                                        />
                                                    </a>
                                                ) : (
                                                    <a
                                                        href={secureAttachmentUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1.5 rounded-lg bg-black/10 px-3 py-1.5 text-xs underline"
                                                    >
                                                        <FileText className="h-4 w-4" />
                                                        {t('عرض الملف المرفق', 'View Attachment')}
                                                    </a>
                                                )}
                                            </div>
                                        );
                                    })()}

                                    {msg.message && <p className="whitespace-pre-wrap leading-relaxed text-xs sm:text-sm">{msg.message}</p>}

                                    <div className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${isMine ? 'opacity-75' : 'text-[var(--color-text-muted)]'}`}>
                                        <span>{msg.time_formatted || ''}</span>
                                        {isMine && (
                                            msg.is_read
                                                ? <CheckCheck className="h-3.5 w-3.5" />
                                                : <Check className="h-3.5 w-3.5" />
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={endRef} />
            </div>

            {/* Attachment Preview */}
            {attachment && (
                <div className="flex items-center justify-between border-t border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2 text-xs">
                    <span className="truncate font-medium">{t('مرفق:', 'Attachment:')} {attachment.name}</span>
                    <button
                        type="button"
                        onClick={() => {
                            setAttachment(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="text-[var(--color-danger)] cursor-pointer"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            )}

            {/* Input Bar */}
            <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-[var(--color-border)] bg-[var(--color-surface)] p-3">
                <label className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-2.5 text-[var(--color-text-muted)] hover:text-[var(--color-primary)] cursor-pointer" title={t('إرفاق صورة أو ملف', 'Attach image or file')}>
                    <Paperclip className="h-4 w-4" />
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,.pdf"
                        className="hidden"
                        onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                    />
                </label>

                <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={t('اكتب رسالتك هنا...', 'Type your message here...')}
                    className="flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                />

                <button
                    type="submit"
                    disabled={sending || (!text.trim() && !attachment)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] disabled:opacity-50 cursor-pointer"
                >
                    <Send className="h-4 w-4" />
                    {t('إرسال', 'Send')}
                </button>
            </form>
        </div>
    );
}
