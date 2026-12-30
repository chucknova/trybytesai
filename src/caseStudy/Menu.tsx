import { useEffect, useRef, useState } from 'react';
import { DEMO } from '../data/stories';
import { COVER, SECTIONS } from './content';

const LINKS = Object.values(SECTIONS);
const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

/** Which section is under the middle of the window. Nothing while the cover is. */
function useCurrentSection() {
  const [current, setCurrent] = useState<string>();
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (isIntersecting) setCurrent(target.id);
        }
      },
      { rootMargin: '-50% 0px -50% 0px' },
    );
    for (const id of ['top', ...LINKS.map(({ id }) => id)]) {
      observer.observe(document.getElementById(id)!);
    }
    return () => observer.disconnect();
  }, []);
  return current;
}

/** Flat on the orange at the very top. Once the page scrolls, it floats. */
function useIsFloating() {
  const [isFloating, setIsFloating] = useState(false);
  useEffect(() => {
    const read = () => setIsFloating(window.scrollY > 24);
    read();
    window.addEventListener('scroll', read, { passive: true });
    const observer = new IntersectionObserver(([{ isIntersecting }]) => {
      if (themeColor) themeColor.content = isIntersecting ? '#d63f00' : '#f6f6f3';
    });
    observer.observe(document.getElementById('sky')!);
    return () => {
      window.removeEventListener('scroll', read);
      observer.disconnect();
    };
  }, []);
  return isFloating;
}

export function Menu() {
  const current = useCurrentSection();
  const isFloating = useIsFloating();
  const list = useRef<HTMLUListElement>(null);
  const marker = useRef<HTMLSpanElement>(null);

  // The marker slides to the current link. On a phone, that link is also brought into view.
  useEffect(() => {
    const link = list.current!.querySelector<HTMLElement>('[aria-current]');
    const { style } = marker.current!;
    style.opacity = link ? '1' : '0';
    if (!link) return;
    style.width = `${link.offsetWidth}px`;
    style.transform = `translateX(${link.offsetLeft}px)`;
    list.current!.scrollTo({ left: link.offsetLeft - 24, behavior: 'smooth' });
  }, [current, isFloating]);

  return (
    <nav className={isFloating ? 'menu menu--floating' : 'menu'} aria-label="Case study">
      <a className="menu__name" href="#top">
        {COVER.name}
      </a>
      <ul className="menu__list" ref={list}>
        <li aria-hidden className="menu__marker-place">
          <span className="menu__marker" ref={marker} />
        </li>
        {LINKS.map(({ id, menu: label }) => (
          <li key={id}>
            <a
              className="menu__link"
              href={`#${id}`}
              aria-current={current === id ? 'true' : undefined}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
      <a className="menu__demo" href={DEMO}>
        Open the demo
      </a>
    </nav>
  );
}
