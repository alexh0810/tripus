import { vi } from 'vitest';

type Handler = (e?: unknown) => void;

export class FakeMap {
  static instances: FakeMap[] = [];
  handlers: Record<string, Handler[]> = {};
  sources: Record<string, { data: unknown; setData(d: unknown): void }> = {};
  layers: unknown[] = [];
  fitBounds = vi.fn();
  easeTo = vi.fn();
  remove = vi.fn();
  setStyle = vi.fn();
  options: Record<string, unknown>;
  constructor(options: Record<string, unknown>) { this.options = options; FakeMap.instances.push(this); }
  on(event: string, cb: Handler) { (this.handlers[event] ??= []).push(cb); return this; }
  once(event: string, cb: Handler) {
    const wrap: Handler = e => { this.handlers[event] = this.handlers[event].filter(h => h !== wrap); cb(e); };
    return this.on(event, wrap);
  }
  fire(event: string, e?: unknown) { this.handlers[event]?.forEach(cb => cb(e)); }
  addSource(id: string, spec: { data: unknown }) {
    const src = { data: spec.data, setData(d: unknown) { src.data = d; } };
    this.sources[id] = src;
  }
  getSource(id: string) { return this.sources[id]; }
  addLayer(layer: unknown) { this.layers.push(layer); }
}

export class FakeMarker {
  static instances: FakeMarker[] = [];
  lngLat: [number, number] | null = null;
  removed = false;
  map: unknown = null;
  handlers: Record<string, Handler[]> = {};
  options: { element?: HTMLElement; draggable?: boolean };
  constructor(options: { element?: HTMLElement; draggable?: boolean } = {}) { this.options = options; FakeMarker.instances.push(this); }
  setLngLat(ll: [number, number] | { lng: number; lat: number }) {
    this.lngLat = Array.isArray(ll) ? ll : [ll.lng, ll.lat];
    return this;
  }
  getLngLat() { return { lng: this.lngLat![0], lat: this.lngLat![1] }; }
  getElement() { return this.options.element!; }
  addTo(map: unknown) { this.map = map; return this; }
  remove() { this.removed = true; return this; }
  on(event: string, cb: Handler) { (this.handlers[event] ??= []).push(cb); return this; }
  fire(event: string) { this.handlers[event]?.forEach(cb => cb()); }
}

export function resetMapMocks() {
  FakeMap.instances = [];
  FakeMarker.instances = [];
}

export default { Map: FakeMap, Marker: FakeMarker };
