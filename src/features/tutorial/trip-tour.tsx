import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { CoachMarks, type CoachStep, type TargetView } from './coach-marks';
import { tutorialSeen } from './tutorial-seen';

/** Wait for the screen to settle (photo, tabs, expenses) before measuring anything. */
const START_DELAY_MS = 900;

/**
 * The guided tour of the trip screen, the first time a trip is opened on this phone
 * (or again after "See the tutorial again" in Settings). Returns the refs to attach and
 * the overlay to render.
 */
export function useTripTour({ tab }: { tab: string }) {
  const { t } = useTranslation();
  const seen = tutorialSeen.useSeen();
  const tabsRef = useRef<TargetView>(null);
  const fabRef = useRef<TargetView>(null);
  const balanceRef = useRef<TargetView>(null);
  const inviteRef = useRef<TargetView>(null);
  const [started, setStarted] = useState(false);

  // Only from the overview tab, where every element of the tour is on screen.
  const wanted = !seen && tab === 'overview';
  useEffect(() => {
    if (!wanted) return;
    const timer = setTimeout(() => setStarted(true), START_DELAY_MS);
    return () => clearTimeout(timer);
  }, [wanted]);

  const finish = useCallback(() => {
    setStarted(false);
    tutorialSeen.markSeen();
  }, []);

  const steps: CoachStep[] = [
    {
      id: 'tabs',
      target: tabsRef,
      title: t('tutorial.steps.tabs.title'),
      body: t('tutorial.steps.tabs.body'),
    },
    {
      id: 'fab',
      target: fabRef,
      title: t('tutorial.steps.fab.title'),
      body: t('tutorial.steps.fab.body'),
    },
    {
      id: 'balance',
      target: balanceRef,
      title: t('tutorial.steps.balance.title'),
      body: t('tutorial.steps.balance.body'),
    },
    {
      id: 'invite',
      target: inviteRef,
      title: t('tutorial.steps.invite.title'),
      body: t('tutorial.steps.invite.body'),
    },
  ];

  return {
    refs: { tabsRef, fabRef, balanceRef, inviteRef },
    element: wanted && started ? <CoachMarks steps={steps} onDone={finish} /> : null,
  };
}
