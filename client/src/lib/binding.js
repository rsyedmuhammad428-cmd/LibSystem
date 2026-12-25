const CLOTH = ['#7a2e2a', '#1f4b5c', '#3e5a34', '#5b3a63', '#86490f', '#2c3f73', '#84344f', '#44413b'];

const hash = (text, seed = 7) => [...text].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, seed);

// This seed gives each of the demo categories a different colour.
const clothOf = (category) => {
    const h = hash(category, 3093);
    return CLOTH[((h ^ (h >>> 13)) >>> 0) % CLOTH.length];
};

/** Each category has its own cloth colour; each title its own emblem and size. */
export const bindingOf = ({ category, title }) => ({
    cloth: clothOf(category),
    emblem: hash(title) % 4,
    height: 74 + (hash(title) % 27),
    width: 40 + (hash(`${title}w`) % 24)
});
