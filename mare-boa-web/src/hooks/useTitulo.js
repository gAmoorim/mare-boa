import { useEffect } from 'react';

export function useTitulo(titulo) {
    useEffect(() => {
        document.title = titulo ? `${titulo} · Maré Boa` : 'Maré Boa — vale a pena ir hoje?';
    }, [titulo]);
}