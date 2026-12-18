import { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';

let sharedState = {
    initialized: false,
    cartCount: 0,
    cartItemsMap: {},
};

const listeners = new Set();

function notify() {
    listeners.forEach((fn) => fn(sharedState));
}

export function setCartState({ cartCount, cartItemsMap }) {
    sharedState = {
        initialized: true,
        cartCount: Number(cartCount ?? 0),
        cartItemsMap: cartItemsMap || {},
    };
    notify();
}

export function useCartState() {
    const props = usePage().props || {};
    const serverCount = Number(props.cartCount ?? 0);
    const serverMap = props.cartItemsMap || {};

    const [state, setState] = useState(() =>
        sharedState.initialized
            ? sharedState
            : { initialized: true, cartCount: serverCount, cartItemsMap: serverMap }
    );

    // Sync whenever Inertia delivers fresh server props (e.g. page navigation or /cart update)
    const serverSignature = `${serverCount}:${JSON.stringify(serverMap)}`;
    useEffect(() => {
        sharedState = {
            initialized: true,
            cartCount: serverCount,
            cartItemsMap: serverMap,
        };
        notify();
    }, [serverSignature]);

    useEffect(() => {
        const listener = (next) => setState(next);
        listeners.add(listener);
        setState(sharedState);
        return () => listeners.delete(listener);
    }, []);

    return {
        cartCount: state.cartCount,
        cartItemsMap: state.cartItemsMap,
        setCartState,
    };
}
