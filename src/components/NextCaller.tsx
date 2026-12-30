import { useScreen } from '../layout/screen';
import { CALLERS, type CallerId } from '../data/callers';

/** Who is on hold until this question is answered: "1 more waiting: Dana", or "Next: Dana". */
export function NextCaller({ caller, count }: { caller: CallerId; count?: boolean }) {
  const { compact } = useScreen();
  return (
    <p className="next-caller">
      <span className="next-caller__dot" />
      {count && !compact ? '1 more waiting' : 'Next'}: {CALLERS[caller].firstName}
    </p>
  );
}
