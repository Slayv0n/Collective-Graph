import { useEffect } from 'react';

const setMeta = (selector, attribute, value) => {
    let element = document.head.querySelector(selector);
    if (!element) {
        element = document.createElement('meta');
        const nameMatch = selector.match(/^meta\[(?:name|property)="([^"]+)"\]$/);
        if (nameMatch) {
            if (selector.includes('property=')) element.setAttribute('property', nameMatch[1]);
            else element.setAttribute('name', nameMatch[1]);
        }
        document.head.appendChild(element);
    }
    element.setAttribute(attribute, value);
};

export function useSeo({ title, description, path }) {
    useEffect(() => {
        document.title = title;
        setMeta('meta[name="description"]', 'content', description);
        setMeta('meta[property="og:title"]', 'content', title);
        setMeta('meta[property="og:description"]', 'content', description);
        setMeta('meta[name="twitter:title"]', 'content', title);
        setMeta('meta[name="twitter:description"]', 'content', description);

        const canonicalUrl = `${window.location.origin}${path}`;
        let canonical = document.head.querySelector('link[rel="canonical"]');
        if (!canonical) {
            canonical = document.createElement('link');
            canonical.setAttribute('rel', 'canonical');
            document.head.appendChild(canonical);
        }
        canonical.setAttribute('href', canonicalUrl);
        setMeta('meta[property="og:url"]', 'content', canonicalUrl);
    }, [title, description, path]);
}
