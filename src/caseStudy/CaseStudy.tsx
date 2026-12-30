import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BellRingingIcon,
  CheckCircleIcon,
  ClockCounterClockwiseIcon,
  PathIcon,
  WarningIcon,
  type Icon,
} from '@phosphor-icons/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { Fragment, useEffect, type ReactNode } from 'react';
import { TwoTone } from '../components/Caption';
import type { Caption } from '../data/captions';
import { linkTo, type Story } from '../data/stories';
import { isReduced } from '../motion/reduced';
import {
  BASIC_FLOWS,
  COVER,
  EDGE_CASE_STORIES,
  HAPPY_PATH,
  MISSED_QUESTIONS,
  SECTIONS,
  type EdgeCase,
  type SectionText,
} from './content';
import { Label } from './Label';
import { LiveTablet } from './LiveTablet';
import { Menu } from './Menu';
import { Problem, Proposal, Today, WhenToAsk, WhoUsesIt } from './Panels';
import { Reveal } from './Reveal';
import { StoryPlayer } from './StoryPlayer';
import { useOpening } from './useOpening';

const PORTFOLIO = `https://${COVER.portfolio}`;

export function CaseStudy() {
  // The page is drawn after the browser looked for the section in the address.
  useEffect(() => {
    const id = location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  }, []);

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion={isReduced ? 'always' : 'never'}>
        <Menu />
        <main>
          <Cover />
          <section id={SECTIONS.why.id} aria-labelledby="why-title">
            <Problem />
            <Today />
            <Proposal />
            <WhoUsesIt />
            <WhenToAsk />
          </section>
          <Section {...SECTIONS.happy} icon={CheckCircleIcon}>
            <StoryPlayer name={SECTIONS.happy.menu} steps={HAPPY_PATH} heading="h3" />
          </Section>
          <Section {...SECTIONS.basic} icon={PathIcon}>
            <StoryPlayer name={SECTIONS.basic.menu} steps={BASIC_FLOWS} heading="h3" />
          </Section>
          <Section {...SECTIONS.edge} icon={WarningIcon}>
            <Ranked />
            {EDGE_CASE_STORIES.map((edgeCase, index) => (
              <Chapter key={edgeCase.id} number={index + 1} {...edgeCase} />
            ))}
          </Section>
          <Section {...SECTIONS.missed} icon={ClockCounterClockwiseIcon}>
            <StoryPlayer name={SECTIONS.missed.menu} steps={MISSED_QUESTIONS} heading="h3" />
          </Section>
        </main>
        <Ending />
      </MotionConfig>
    </LazyMotion>
  );
}

function Cover() {
  const ref = useOpening();
  return (
    <header className="cover" id="top" ref={ref}>
      <div className="cover__sky" id="sky" aria-hidden>
        <Lights />
      </div>
      <h1 className="cover__question">
        {COVER.question.map((word, index) => (
          <Fragment key={index}>
            <span className="cover__word">
              <span className="cover__tap">{word}</span>
            </span>{' '}
            {index === 2 && <br className="cover__break" />}
          </Fragment>
        ))}
      </h1>
      <p className="cover__answer" data-rest>
        {COVER.answer}
      </p>
      <p className="cover__by" data-rest>
        {COVER.by} <Portfolio />
      </p>
      <LiveTablet />
      <p className="cover__note" data-rest>
        {COVER.note}
      </p>
    </header>
  );
}

/** Soft light that drifts across the orange. */
const Lights = () => (
  <div className="lights">
    <span className="lights__one" />
    <span className="lights__two" />
    <span className="lights__fold" />
  </div>
);

const Portfolio = () => (
  <a className="portfolio" href={PORTFOLIO}>
    {COVER.portfolio}
  </a>
);

interface ButtonProps {
  href: string;
  /** For screen readers, when the text alone doesn't say where it goes. */
  label?: string;
  light?: boolean;
  children: string;
}

const Button = ({ href, label, light, children }: ButtonProps) => (
  <a className={light ? 'button button--light' : 'button'} href={href} aria-label={label}>
    {children}
    <span className="button__circle" aria-hidden>
      <ArrowUpRightIcon weight="bold" />
      <ArrowUpRightIcon weight="bold" />
    </span>
  </a>
);

const TryIt = ({ story, name }: { story: Story; name: string }) => (
  <Button href={linkTo(story)} label={`Try it: ${name}`}>
    Try it
  </Button>
);

interface SectionProps extends SectionText {
  icon: Icon;
  children: ReactNode;
}

const Section = ({ id, menu, heading, body, story, icon, children }: SectionProps) => (
  <section id={id} className="part" aria-labelledby={`${id}-title`}>
    <Reveal as="header" className="opener">
      <Label icon={icon}>{menu}</Label>
      <h2 className="title" id={`${id}-title`}>
        <TwoTone heading={heading} />
      </h2>
      <p className="text">{body}</p>
      {story && <TryIt story={story} name={menu} />}
    </Reveal>
    {children}
  </section>
);

const oneLine = (heading: Caption['heading']) => heading.join(' ');

/** Most likely or most harmful first. Each one leads to its own story. */
const Ranked = () => (
  <ol className="ranked">
    {EDGE_CASE_STORIES.map(({ id, heading, reason }, index) => (
      <Reveal as="li" key={id} index={index}>
        <a className="ranked__link" href={`#${id}`}>
          <span className="ranked__number" aria-hidden>
            {index + 1}
          </span>
          <span className="ranked__name">{oneLine(heading)}</span>
          <span className="ranked__reason">{reason}</span>
          <ArrowRightIcon className="ranked__arrow" weight="bold" aria-hidden />
        </a>
      </Reveal>
    ))}
  </ol>
);

/** One edge case: what goes wrong, then how the design handles it. */
const Chapter = (props: EdgeCase & { number: number }) => {
  const { id, number, heading, story, problem, decision, steps } = props;
  return (
    <article className="chapter" id={id} aria-labelledby={`${id}-title`}>
      <Reveal as="header" className="chapter__text">
        <div className="opener">
          <Label icon={BellRingingIcon}>Edge case {number} of 4</Label>
          <h3 className="title title--small" id={`${id}-title`}>
            <TwoTone heading={heading} />
          </h3>
          <TryIt story={story} name={oneLine(heading)} />
        </div>
        <dl className="chapter__points">
          <div>
            <dt>What goes wrong</dt>
            <dd>{problem}</dd>
          </div>
          <div>
            <dt>What I need to decide</dt>
            <dd>{decision}</dd>
          </div>
        </dl>
      </Reveal>
      <StoryPlayer name={oneLine(heading)} steps={steps} heading="h4" />
    </article>
  );
};

const Ending = () => (
  <footer className="ending">
    <Lights />
    <div className="ending__inside">
      <div>
        <p className="ending__by">{COVER.by}</p>
        <Portfolio />
        <p className="ending__note">{COVER.note}</p>
      </div>
      <Button href="/" light>
        Open the demo
      </Button>
    </div>
  </footer>
);
