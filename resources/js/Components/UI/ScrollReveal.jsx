import { useEffect, useRef, useState } from 'react';

const VARIANT_CLASSES = {
    'fade-up': 'sr-fade-up',
    'fade-down': 'sr-fade-down',
    'fade-in': 'sr-fade-in',
    'scale-in': 'sr-scale-in',
    'slide-start': 'sr-slide-start',
    'slide-end': 'sr-slide-end',
};

/**
 * Precision scroll-triggered reveal wrapper using IntersectionObserver.
 * Respects `prefers-reduced-motion`, triggers once by default, and supports staggered delays.
 */
export default function ScrollReveal({
    children,
    as: Tag = 'div',
    variant = 'fade-up',
    delay = 0,
    duration = 620,
    threshold = 0.12,
    rootMargin = '0px 0px -40px 0px',
    once = true,
    className = '',
    style = {},
    ...rest
}) {
    const ref = useRef(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') {
            setVisible(true);
            return;
        }

        const prefersReduced =
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (prefersReduced || typeof IntersectionObserver === 'undefined') {
            setVisible(true);
            return;
        }

        const el = ref.current;
        if (!el) return;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setVisible(true);
                        if (once) observer.unobserve(entry.target);
                    } else if (!once) {
                        setVisible(false);
                    }
                });
            },
            { threshold, rootMargin }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [threshold, rootMargin, once]);

    const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES['fade-up'];

    return (
        <Tag
            ref={ref}
            className={`sr-base ${variantClass} ${visible ? 'sr-visible' : ''} ${className}`}
            style={{
                '--sr-delay': `${delay}ms`,
                '--sr-duration': `${duration}ms`,
                ...style,
            }}
            {...rest}
        >
            {children}
        </Tag>
    );
}
