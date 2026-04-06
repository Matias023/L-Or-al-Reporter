export {};

declare global {
  interface Window {
    L?: {
      map: (element: HTMLElement, options?: Record<string, unknown>) => any;
      tileLayer: (url: string, options?: Record<string, unknown>) => any;
      circleMarker: (latlng: [number, number], options?: Record<string, unknown>) => any;
      layerGroup: (layers?: any[]) => any;
      latLngBounds: (latlngs: Array<[number, number]>) => any;
    };
  }
}
