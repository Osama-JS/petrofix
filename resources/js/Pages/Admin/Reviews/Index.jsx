import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Check, CheckCircle2, Clock, MessageSquare, MessageSquareReply, Star, Trash2 } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import DataTable from '@/Components/UI/DataTable';
import Badge from '@/Components/UI/Badge';
import Button from '@/Components/UI/Button';
import Modal from '@/Components/UI/Modal';
import SelectInput from '@/Components/UI/SelectInput';
import StatCard from '@/Components/UI/StatCard';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { useI18n } from '@/lib/i18n';

export default function AdminReviewsIndex({ reviews, stats = {}, filters }) {
    const [replyReview, setReplyReview] = useState(null);
    const [replyText, setReplyText] = useState('');
    const { confirm, confirmProps } = useConfirm();
    const { t } = useI18n();

    const RATING_OPTIONS = [
        { value: '5', label: t('5 نجوم', '5 Stars') },
        { value: '4', label: t('4 نجوم', '4 Stars') },
        { value: '3', label: t('3 نجوم', '3 Stars') },
        { value: '2', label: t('نجمتان', '2 Stars') },
        { value: '1', label: t('نجمة واحدة', '1 Star') },
    ];

    const STATUS_OPTIONS = [
        { value: 'pending', label: t('بانتظار المراجعة', 'Pending Review') },
        { value: 'approved', label: t('معتمد ومنشور', 'Approved & Published') },
    ];

    const updateFilter = (key, value) => {
        const next = { ...filters, [key]: value || undefined, page: 1 };
        const cleaned = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== ''));
        router.get(route('admin.reviews.index'), cleaned, { preserveState: true, preserveScroll: true, replace: true });
    };

    const submitReply = (e) => {
        e.preventDefault();
        router.patch(route('admin.reviews.reply', replyReview.id), { admin_reply: replyText }, {
            preserveScroll: true,
            onSuccess: () => setReplyReview(null),
        });
    };

    const columns = [
        {
            key: 'product',
            label: t('المنتج والعميل', 'Product & Customer'),
            render: (row) => (
                <div>
                    <p className="font-bold text-xs">{row.product?.name}</p>
                    <p className="text-[11px] text-[var(--color-text-muted)]">{row.user?.name}</p>
                </div>
            ),
        },
        {
            key: 'rating',
            label: t('التقييم', 'Rating'),
            render: (row) => (
                <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className={`h-3.5 w-3.5 ${s <= row.rating ? 'fill-[var(--color-accent)] text-[var(--color-accent)]' : 'text-[var(--color-border)]'}`} />
                    ))}
                </div>
            ),
        },
        {
            key: 'comment',
            label: t('التعليق', 'Comment'),
            render: (row) => (
                <div className="max-w-xs">
                    {row.title && <p className="text-xs font-bold">{row.title}</p>}
                    <p className="text-xs text-[var(--color-text-muted)] line-clamp-2">{row.comment}</p>
                </div>
            ),
        },
        {
            key: 'status',
            label: t('الحالة', 'Status'),
            render: (row) => (
                <div className="flex flex-wrap gap-1">
                    <Badge variant={row.is_approved ? 'success' : 'warning'}>{row.is_approved ? t('معتمد', 'Approved') : t('بانتظار المراجعة', 'Pending')}</Badge>
                    {row.is_featured_testimonial && <Badge variant="primary">{t('رأي مميز', 'Featured')}</Badge>}
                </div>
            ),
        },
        {
            key: 'actions',
            label: t('إجراءات', 'Actions'),
            render: (row) => (
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => router.patch(route('admin.reviews.approve', row.id), {}, { preserveScroll: true })}
                        className={`rounded-lg border p-1.5 cursor-pointer ${row.is_approved ? 'border-[var(--color-success)] text-[var(--color-success)]' : 'border-[var(--color-border)] hover:bg-[var(--color-bg)]'}`}
                        title={row.is_approved ? t('إخفاء', 'Hide') : t('اعتماد ونشر', 'Approve & Publish')}
                    >
                        <Check className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => router.patch(route('admin.reviews.featured', row.id), {}, { preserveScroll: true })}
                        className={`rounded-lg border p-1.5 cursor-pointer ${row.is_featured_testimonial ? 'border-[var(--color-accent)] text-[var(--color-accent)]' : 'border-[var(--color-border)] hover:bg-[var(--color-bg)]'}`}
                        title={t('إبراز في آراء العملاء بالرئيسية', 'Feature in Homepage Testimonials')}
                    >
                        <Star className={`h-4 w-4 ${row.is_featured_testimonial ? 'fill-current' : ''}`} />
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setReplyReview(row);
                            setReplyText(row.admin_reply || '');
                        }}
                        className="rounded-lg border border-[var(--color-border)] p-1.5 hover:bg-[var(--color-bg)] cursor-pointer"
                        title={t('رد الإدارة', 'Admin Reply')}
                    >
                        <MessageSquareReply className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => confirm({
                            title: t('حذف التقييم', 'Delete Review'),
                            message: t('هل أنت متأكد من حذف هذا التقييم نهائياً؟', 'Are you sure you want to permanently delete this review?'),
                            confirmText: t('حذف', 'Delete'),
                            variant: 'danger',
                            onConfirm: () => router.delete(route('admin.reviews.destroy', row.id), { preserveScroll: true }),
                        })}
                        className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                </div>
            ),
        },
    ];

    return (
        <AdminLayout
            title={t('آراء وتقييمات العملاء', 'Customer Reviews & Ratings')}
            subtitle={t('مراجعة واعتماد تقييمات المنتجات وإبراز آراء العملاء المميزة في واجهة المتجر.', 'Moderate product reviews, reply to customers, and feature testimonials on your storefront.')}
        >
            <Head title={t('التقييمات والآراء', 'Reviews & Ratings')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard
                        label={t('إجمالي التقييمات', 'Total Reviews')}
                        value={stats.total ?? 0}
                        icon={MessageSquare}
                        tone="primary"
                        active={!filters.status}
                        onClick={() => updateFilter('status', undefined)}
                    />
                    <StatCard
                        label={t('بانتظار المراجعة', 'Pending Review')}
                        value={stats.pending ?? 0}
                        icon={Clock}
                        tone="warning"
                        active={filters.status === 'pending'}
                        onClick={() => updateFilter('status', filters.status === 'pending' ? undefined : 'pending')}
                    />
                    <StatCard
                        label={t('تقييمات معتمدة', 'Approved Reviews')}
                        value={stats.approved ?? 0}
                        icon={CheckCircle2}
                        tone="success"
                        active={filters.status === 'approved'}
                        onClick={() => updateFilter('status', filters.status === 'approved' ? undefined : 'approved')}
                    />
                    <StatCard
                        label={t('متوسط التقييم العام', 'Average Rating')}
                        value={`${stats.avg_rating ?? 0} / 5`}
                        icon={Star}
                        tone="accent"
                    />
                </div>

                <DataTable
                    columns={columns}
                    data={reviews.data}
                    pagination={reviews}
                    routeUrl={route('admin.reviews.index')}
                    filters={filters}
                    searchPlaceholder={t('ابحث بالتعليق، اسم المنتج، أو العميل...', 'Search by comment, product name, or customer...')}
                    filterSlot={
                        <>
                            <div className="w-44">
                                <SelectInput
                                    isClearable
                                    placeholder={t('حالة التقييم', 'Review Status')}
                                    options={STATUS_OPTIONS}
                                    value={STATUS_OPTIONS.find((o) => o.value === filters.status) || null}
                                    onChange={(opt) => updateFilter('status', opt?.value)}
                                />
                            </div>
                            <div className="w-36">
                                <SelectInput
                                    isClearable
                                    placeholder={t('عدد النجوم', 'Star Rating')}
                                    options={RATING_OPTIONS}
                                    value={RATING_OPTIONS.find((o) => o.value === String(filters.rating)) || null}
                                    onChange={(opt) => updateFilter('rating', opt?.value)}
                                />
                            </div>
                        </>
                    }
                />
            </div>

            <Modal open={Boolean(replyReview)} onClose={() => setReplyReview(null)} title={t('رد إدارة المتجر على التقييم', 'Store Reply to Review')}>
                <form onSubmit={submitReply} className="space-y-4">
                    <textarea
                        rows={4}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={t('اكتب رد المتجر ليظهر أسفل تقييم العميل...', 'Write your reply to appear beneath the customer review...')}
                        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                    />
                    <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setReplyReview(null)}>{t('إلغاء', 'Cancel')}</Button>
                        <Button type="submit">{t('حفظ الرد', 'Save Reply')}</Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
