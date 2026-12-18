/**
 * Precision parabolic "Ball-to-Cart" throw animation using Web Animations API.
 * Morphs the product image into a crisp circular ball, arcs it smoothly into the
 * visible Cart icon (desktop or mobile), and triggers a spring catch-bounce on arrival.
 */
function findVisibleCartTarget() {
    if (typeof document === 'undefined') return null;
    const candidates = Array.from(document.querySelectorAll('[data-cart-target="true"]'));
    for (const el of candidates) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            return el;
        }
    }
    return null;
}

export function animateFlyToCart(sourceEl, imageSrc = null) {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (!sourceEl) return;

    const prefersReduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const targetEl = findVisibleCartTarget();
    if (!targetEl) return;

    const srcRect = sourceEl.getBoundingClientRect();
    const dstRect = targetEl.getBoundingClientRect();

    if (srcRect.width === 0 || dstRect.width === 0) return;

    const ballSize = 82;
    const startX = srcRect.left + srcRect.width / 2;
    const startY = srcRect.top + srcRect.height / 2;
    const endX = dstRect.left + dstRect.width / 2;
    const endY = dstRect.top + dstRect.height / 2;

    // Quadratic Bezier control point: graceful high arc so the user clearly tracks the ball
    const midX = (startX + endX) / 2;
    const arcLift = Math.min(280, Math.max(150, Math.hypot(endX - startX, endY - startY) * 0.4));
    const ctrlY = Math.min(startY, endY) - arcLift;

    const ball = document.createElement('div');
    ball.setAttribute('aria-hidden', 'true');
    Object.assign(ball.style, {
        position: 'fixed',
        left: `${startX - ballSize / 2}px`,
        top: `${startY - ballSize / 2}px`,
        width: `${ballSize}px`,
        height: `${ballSize}px`,
        borderRadius: '9999px',
        overflow: 'hidden',
        zIndex: '9999',
        pointerEvents: 'none',
        border: '3px solid var(--color-primary)',
        backgroundColor: 'var(--color-surface)',
        boxShadow: '0 14px 30px rgba(0, 0, 0, 0.25)',
        willChange: 'transform, opacity',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    });

    if (imageSrc) {
        const img = document.createElement('img');
        img.src = imageSrc;
        img.alt = '';
        Object.assign(img.style, {
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
        });
        ball.appendChild(img);
    } else {
        ball.style.backgroundColor = 'var(--color-primary)';
        ball.style.color = 'var(--color-primary-foreground)';
        ball.innerHTML =
            '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>';
    }

    document.body.appendChild(ball);

    // Sample 18 points along the quadratic Bezier curve for true parabolic physics
    const steps = 18;
    const keyframes = [];
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        // Ease-in-out timing curve along the path
        const u = 1 - t;
        const x = u * u * startX + 2 * u * t * midX + t * t * endX;
        const y = u * u * startY + 2 * u * t * ctrlY + t * t * endY;
        const dx = x - startX;
        const dy = y - startY;

        // Slight pop-up at launch (t=0.15 -> scale 1.08), then shrink neatly into cart (t=1 -> scale 0.28)
        let scale;
        if (t < 0.15) {
            scale = 0.85 + (t / 0.15) * 0.23;
        } else {
            scale = 1.08 - ((t - 0.15) / 0.85) * 0.8;
        }
        const rotate = t * 340;
        const opacity = t > 0.82 ? Math.max(0.15, 1 - (t - 0.82) / 0.18) : 1;

        keyframes.push({
            transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${rotate.toFixed(0)}deg)`,
            opacity,
            offset: t,
        });
    }

    const anim = ball.animate(keyframes, {
        duration: 1550,
        easing: 'cubic-bezier(0.22, 0.72, 0.28, 1)',
        fill: 'forwards',
    });

    anim.onfinish = () => {
        ball.remove();
        // Trigger crisp catch-pop on the cart target button
        targetEl.classList.remove('cart-catch-pop');
        // Force reflow to restart animation reliably
        void targetEl.offsetWidth;
        targetEl.classList.add('cart-catch-pop');
        setTimeout(() => targetEl.classList.remove('cart-catch-pop'), 450);
    };
}
