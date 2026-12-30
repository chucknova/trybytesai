import chicken from '../assets/dishes/chicken-platter.webp';
import lamb from '../assets/dishes/lamb-platter.webp';
import grill from '../assets/dishes/mixed-grill.webp';

/** The photos on the link to pay and on the order. Made with Figma's image generator. */
const PHOTOS: Record<string, string> = {
  'lamb platters': lamb,
  'mixed grills': grill,
  'chicken platters': chicken,
};

// Ready before a chat needs one, and only after everything that matters more.
window.addEventListener('load', () => {
  for (const src of Object.values(PHOTOS)) new Image().src = src;
});

/** Decorative: the name of the dish is always written next to it. */
export const DishPicture = ({ dish }: { dish: string }) => (
  <img className="dish" src={PHOTOS[dish]} width={720} height={405} alt="" />
);
