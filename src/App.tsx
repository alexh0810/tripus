import { useCallback, useEffect, useRef, useState } from 'react';
import { defaultDayFilter } from './model/rules';
import type { Category, DayFilter, Place } from './model/types';
import { AddPlace } from './screens/AddPlace';
import { Main } from './screens/Main';
import { PlaceCard } from './screens/PlaceCard';
import { Recap } from './screens/Recap';
import { Setup } from './screens/Setup';
import { useTrip } from './store/useTrip';
import { Toast } from './ui/Toast';

type Screen = { name: 'main' | 'setup' | 'add' | 'recap' } | { name: 'place'; id: string };

export default function App() {
  const store = useTrip();
  const [screen, setScreen] = useState<Screen>({ name: 'main' });
  const [tab, setTab] = useState<Category>('visit');
  const [dayChoice, setDay] = useState<DayFilter | null>(null);
  const [message, setMessage] = useState('');
  const openTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(openTimer.current), []);
  const clearToast = useCallback(() => setMessage(''), []);
  const toMain = useCallback(() => setScreen({ name: 'main' }), []);
  const toast = <Toast message={message} onDone={clearToast} />;

  if (!store.ready) {
    return <div className="grid h-dvh place-items-center font-hand text-5xl text-taupe">TripUs</div>;
  }
  const trip = store.trip;
  if (!trip) return <><Setup store={store} toast={setMessage} onDone={toMain} />{toast}</>;
  const day = dayChoice ?? defaultDayFilter(trip);

  async function toggle(id: string) {
    const before = trip!.places.find(p => p.id === id);
    if (!before) return;
    window.clearTimeout(openTimer.current);
    setScreen({ name: 'main' }); // show the map first so the token move is visible
    try {
      await store.toggleReached(id);
    } catch {
      setMessage("Couldn't save that. Try again.");
      return;
    }
    if (before.reachedAt != null) {
      setMessage(`${before.name} unticked. The group steps back.`);
      return;
    }
    openTimer.current = window.setTimeout(() => setScreen({ name: 'place', id }), 1100);
  }

  function placeAdded(place: Place) {
    setTab(place.category);
    if (place.plannedDay && day !== 'all') setDay(place.plannedDay);
    setScreen({ name: 'main' });
    setMessage(`${place.name} is on the map.`);
  }

  let overlay = null;
  if (screen.name === 'place') {
    overlay = <PlaceCard key={screen.id} store={store} placeId={screen.id} onBack={toMain} onToggle={toggle} toast={setMessage} />;
  } else if (screen.name === 'add') {
    overlay = <AddPlace store={store} defaultCategory={tab} defaultDay={day === 'all' ? undefined : day} onDone={placeAdded} onBack={toMain} toast={setMessage} />;
  } else if (screen.name === 'recap') {
    overlay = <Recap store={store} onBack={toMain} toast={setMessage} />;
  } else if (screen.name === 'setup') {
    overlay = <Setup store={store} toast={setMessage} onDone={toMain} onBack={toMain} />;
  }

  return (
    <>
      <Main
        store={store}
        hidden={overlay != null}
        tab={tab}
        onTab={setTab}
        day={day}
        onDay={setDay}
        onOpenPlace={id => setScreen({ name: 'place', id })}
        onToggle={toggle}
        onAdd={() => setScreen({ name: 'add' })}
        onRecap={() => setScreen({ name: 'recap' })}
        onEditTrip={() => setScreen({ name: 'setup' })}
      />
      {overlay}
      {toast}
    </>
  );
}
