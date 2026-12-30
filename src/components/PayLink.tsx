import { orderTotal, type PlacedOrder } from '../data/callers';
import { DishPicture } from './DishPicture';
import './PayLink.css';

/** The link to pay, as it looks in someone's text messages. It doesn't open anything. */
export function PayLink({ title, order }: { title: string; order: PlacedOrder }) {
  return (
    <>
      <DishPicture dish={order.dish} />
      <span className="pay-link__text">
        <strong className="pay-link__title">{title}</strong>
        <span className="pay-link__detail">
          {order.amount} {order.dish}, ${orderTotal(order)}
        </span>
      </span>
    </>
  );
}
