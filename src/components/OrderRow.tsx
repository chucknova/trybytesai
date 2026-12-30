import { CheckIcon, PlusIcon } from '@phosphor-icons/react';
import { AnimatePresence, m } from 'motion/react';
import { MOTION } from '../config/timing';
import { orderTotal, orderWhen } from '../data/callers';
import type { OrderView } from '../scene';
import { DishPicture } from './DishPicture';
import { RollingNumber } from './RollingNumber';
import './OrderRow.css';

/**
 * The order on this call. It is there as soon as the caller asks, but only counts once the kitchen
 * has answered: then the plus becomes a check and the total goes up.
 */
export function OrderRow({ view }: { view: OrderView | undefined }) {
  return (
    <AnimatePresence initial={false}>
      {view && (
        <m.div
          className={`order order--${view.status}`}
          role="group"
          aria-label="Order on this call"
          initial={{ opacity: 0, y: MOTION.orderRise, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ ...MOTION.spring, opacity: MOTION.bubbleFade }}
        >
          <span className="order__picture">
            <DishPicture dish={view.order.dish} />
          </span>
          <div className="order__text">
            <p className="order__title">
              {view.order.amount} {view.order.dish}
            </p>
            <p className="order__detail">
              <span className="order__when">{orderWhen(view.order)}</span>
              <span className="order__tags">
                <AnimatePresence initial={false}>
                  <m.span
                    key={view.tag}
                    className="order__tag"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={MOTION.statusFade}
                  >
                    {view.tag}
                  </m.span>
                </AnimatePresence>
              </span>
            </p>
          </div>
          <p className="order__total">
            <span className="order__label">Total</span>
            <span className="order__amount">
              $<RollingNumber value={view.status === 'added' ? orderTotal(view.order) : 0} />
            </span>
          </p>
          <span className="order__box" aria-hidden>
            <PlusIcon weight="bold" />
            <AnimatePresence initial={false}>
              {view.status === 'added' && (
                <m.span
                  className="order__check"
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ ...MOTION.orderTick, opacity: MOTION.bubbleFade }}
                >
                  <CheckIcon weight="bold" />
                </m.span>
              )}
            </AnimatePresence>
          </span>
        </m.div>
      )}
    </AnimatePresence>
  );
}
