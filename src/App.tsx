import { useCallback, useEffect, useRef, useState } from 'react';
import { defaultDayFilter } from './model/rules';
import type { Category, DayFilter, Place } from './model/types';
import { AddPlace } from './screens/AddPlace';
import { Itinerary } from './screens/Itinerary';
import { Main } from './screens/Main';
import { PlaceCard } from './screens/PlaceCard';
import { Recap } from './screens/Recap';
import { Setup } from './screens/Setup';
import { useTrip } from './store/useTrip';
import { Toast } from './ui/Toast';

type Screen =
  | { name: 'main' | 'setup' | 'recap' | 'itinerary' }
  | { name: 'add'; day?: number; fromItinerary?: boolean }
  | { name: 'place' | 'edit'; id: string; fromItinerary?: boolean };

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
    return <div className="grid h-dvh place-items-center font-hand text-5xl text-navy">TripUs</div>;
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
    setScreen({ name: screen.name === 'add' && screen.fromItinerary ? 'itinerary' : 'main' });
    setMessage(`${place.name} is on the map.`);
  }
  const toItinerary = () => setScreen({ name: 'itinerary' });

  let overlay = null;
  if (screen.name === 'place') {
    const { id, fromItinerary } = screen;
    overlay = <PlaceCard key={id} store={store} placeId={id} onBack={fromItinerary ? toItinerary : toMain}
      onEdit={() => setScreen({ name: 'edit', id, fromItinerary })} onToggle={toggle} toast={setMessage} />;
  } else if (screen.name === 'add') {
    const back = screen.fromItinerary ? toItinerary : toMain;
    const preset = screen.day ?? (day === 'all' ? undefined : day);
    overlay = <AddPlace store={store} defaultCategory={tab} defaultDay={preset} onDone={placeAdded} onBack={back} toast={setMessage} />;
  } else if (screen.name === 'edit') {
    const { id, fromItinerary } = screen;
    const toCard = () => setScreen({ name: 'place', id, fromItinerary });
    const editing = trip.places.find(p => p.id === id);
    overlay = editing
      ? <AddPlace key={id} store={store} defaultCategory={editing.category} place={editing} onBack={toCard}
          onDone={() => { toCard(); setMessage('Changes saved.'); }} toast={setMessage} />
      : null;
  } else if (screen.name === 'itinerary') {
    overlay = <Itinerary store={store} onBack={toMain} toast={setMessage}
      onOpenPlace={id => setScreen({ name: 'place', id, fromItinerary: true })}
      onAdd={d => setScreen({ name: 'add', day: d, fromItinerary: true })} />;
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
        onPlan={(id, d) => store.updatePlace(id, { plannedDay: d }).catch(() => setMessage("Couldn't save that. Try again."))}
        onAdd={() => setScreen({ name: 'add' })}
        onRecap={() => setScreen({ name: 'recap' })}
        onItinerary={toItinerary}
        onEditTrip={() => setScreen({ name: 'setup' })}
      />
      {overlay}
      {toast}
    </>
  );
}
