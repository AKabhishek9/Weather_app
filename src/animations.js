// Keep motion inside the landscape. CSS handles reduced motion and theme changes.
export function setScene(hero, current) {
    hero.classList.toggle('night', !current.is_day);
    const text = current.condition.text.toLowerCase();
    const scene = /snow|blizzard|ice/.test(text) ? 'snow'
        : /rain|drizzle|thunder|shower|sleet/.test(text) ? 'rain'
        : /fog|mist|haze/.test(text) ? 'mist'
        : /overcast/.test(text) ? 'cloudy' : 'clear';
    hero.dataset.scene = scene;
    const layer = hero.querySelector('.particles');
    if (layer.dataset.scene === scene) return;
    layer.dataset.scene = scene;
    layer.replaceChildren();
    if (scene !== 'rain' && scene !== 'snow') return;
    const flakes = scene === 'snow';
    const count = flakes ? 40 : 68;
    for (let i = 0; i < count; i++) {
        const drop = document.createElement('i');
        drop.style.left = (Math.random() * 100) + '%';
        drop.style.animationDelay = (-Math.random() * 8) + 's';
        drop.style.animationDuration = ((flakes ? 5 : .85) * (.7 + Math.random())) + 's';
        layer.append(drop);
    }
}
