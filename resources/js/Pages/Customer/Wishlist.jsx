import { Head, Link } from '@inertiajs/react';
import { Bookmark } from 'lucide-react';
import CustomerLayout from '@/Layouts/CustomerLayout';
import ProductCard from '@/Components/Storefront/ProductCard';
import Button from '@/Components/UI/Button';
import { useI18n } from '@/lib/i18n';

export default function Wishlist({ products = [] }) {
    const { t } = useI18n();

    return (
        <CustomerLayout title={t('المفضلة', 'Wishlist')}>
            <Head title={t('المفضلة', 'Wishlist')} />
            {products.length === 0 ? (
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-10 text-center">
                    <Bookmark className="mx-auto mb-3 h-10 w-10 text-[var(--color-text-muted)] opacity-50" />
                    <p className="text-sm font-bold mb-1">{t('قائمة المفضلة فارغة', 'Your wishlist is empty')}</p>
                    <p className="text-xs text-[var(--color-text-muted)] mb-5">
                        {t('احفظ المنتجات التي تعجبك للرجوع إليها بسهولة لاحقاً.', 'Save products you love to easily find them again later.')}
                    </p>
                    <Link href={route('products.index')}>
                        <Button size="sm">{t('تصفح المنتجات', 'Browse Products')}</Button>
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {products.map((p) => <ProductCard key={p.id} product={p} />)}
                </div>
            )}
        </CustomerLayout>
    );
}
