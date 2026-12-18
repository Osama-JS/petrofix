import { Head, Link, usePage } from '@inertiajs/react';
import { FileCheck2, Mail, ShieldCheck } from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import SeoHead from '@/Components/SEO/SeoHead';
import { useI18n } from '@/lib/i18n';

export default function PolicyPage({ titleAr, titleEn, contentAr, contentEn }) {
    const { storeSettings } = usePage().props;
    const { t, locale } = useI18n();

    const title = locale === 'en' ? titleEn : titleAr;
    const content = (locale === 'en' ? (contentEn || contentAr) : (contentAr || contentEn)) || '';
    const paragraphs = content.split(/\n\s*\n/).filter(Boolean);

    return (
        <StorefrontLayout>
            <SeoHead title={title} description={content} />
            <div className="mx-auto max-w-4xl px-4 py-12 space-y-6">
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7 sm:p-9 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-5">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                                <FileCheck2 className="h-5 w-5" />
                            </div>
                            <div>
                                <h1 className="text-xl font-extrabold">{title}</h1>
                                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                    {storeSettings?.tax?.legal_name || storeSettings?.store_name}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--color-text-muted)]">
                            {storeSettings?.tax?.cr_number && (
                                <span className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1">
                                    CR: {storeSettings.tax.cr_number}
                                </span>
                            )}
                            {storeSettings?.tax?.vat_number && (
                                <span className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1">
                                    VAT: {storeSettings.tax.vat_number}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="space-y-4 text-sm leading-8 text-[var(--color-text)]">
                        {paragraphs.length > 0 ? (
                            paragraphs.map((p, i) => (
                                <p key={i} className="whitespace-pre-line">
                                    {p}
                                </p>
                            ))
                        ) : (
                            <p className="text-[var(--color-text-muted)]">
                                {t('لم يتم إضافة محتوى لهذه الصفحة بعد.', 'No content has been added for this policy yet.')}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-5 text-xs">
                        <div className="flex items-center gap-1.5 text-[var(--color-text-muted)]">
                            <ShieldCheck className="h-4 w-4 text-[var(--color-success)]" />
                            <span>{t('متوافق مع نظام التجارة الإلكترونية في المملكة العربية السعودية', 'Compliant with Saudi Arabian E-Commerce Law')}</span>
                        </div>
                        <Link
                            href={route('contact.index')}
                            className="inline-flex items-center gap-1.5 font-bold text-[var(--color-primary)] hover:underline"
                        >
                            <Mail className="h-3.5 w-3.5" />
                            {t('هل لديك استفسار؟ تواصل معنا', 'Have a question? Contact Us')}
                        </Link>
                    </div>
                </div>
            </div>
        </StorefrontLayout>
    );
}
