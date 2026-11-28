import { setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

// Vite pre-bundles maplibre-gl, so its own import.meta.url lookup misses the worker file.
setWorkerUrl(workerUrl);
