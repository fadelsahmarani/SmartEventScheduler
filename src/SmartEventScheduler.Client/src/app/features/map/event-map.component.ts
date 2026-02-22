import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  OnChanges,
  OnDestroy,
  AfterViewInit,
  SimpleChanges,
  signal,
  inject,
  PLATFORM_ID,
  ElementRef,
  ViewChild
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';

interface LatLng {
  lat: number;
  lng: number;
}

@Component({
  selector: 'app-event-map',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div #mapContainer class="w-full h-full rounded-xl" style="min-height: 200px;"></div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      height: 100%;
    }
  `]
})
export class EventMapComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('mapContainer', { static: true }) mapContainer!: ElementRef<HTMLDivElement>;

  /** Latitude for the marker. Defaults to Paris. */
  @Input() lat: number = 48.8566;
  /** Longitude for the marker. Defaults to Paris. */
  @Input() lng: number = 2.3522;
  /** When true, map clicks emit new coordinates and the marker is draggable. */
  @Input() editMode: boolean = false;

  /** Emitted when user picks a new location (editMode only). */
  @Output() coordinatesChanged = new EventEmitter<LatLng>();

  private readonly _platformId = inject(PLATFORM_ID);
  private _map: any = null;
  private _marker: any = null;
  private _L: any = null;
  private _initialized = false;

  async ngAfterViewInit(): Promise<void> {
    if (!isPlatformBrowser(this._platformId)) return;
    await this.initMap();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this._initialized) return;
    if (changes['lat'] || changes['lng']) {
      this.updateMarker(this.lat, this.lng);
    }
  }

  ngOnDestroy(): void {
    if (this._map) {
      this._map.remove();
      this._map = null;
    }
  }

  private async initMap(): Promise<void> {
    // Dynamically import Leaflet to avoid SSR issues
    const L = await import('leaflet');
    this._L = L;

    // Fix Leaflet default icon paths when bundled
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
      iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png'
    });

    this._map = L.map(this.mapContainer.nativeElement).setView([this.lat, this.lng], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(this._map);

    this._marker = L.marker([this.lat, this.lng], {
      draggable: this.editMode
    }).addTo(this._map);

    if (this.editMode) {
      // Drag events on the marker
      this._marker.on('dragend', () => {
        const pos: L.LatLng = this._marker.getLatLng();
        this.coordinatesChanged.emit({ lat: pos.lat, lng: pos.lng });
      });

      // Click anywhere on the map to pick location
      this._map.on('click', (e: L.LeafletMouseEvent) => {
        this._marker.setLatLng(e.latlng);
        this.coordinatesChanged.emit({ lat: e.latlng.lat, lng: e.latlng.lng });
      });
    }

    this._initialized = true;

    // Force Leaflet to recalculate size after mount
    setTimeout(() => this._map?.invalidateSize(), 100);
  }

  private updateMarker(lat: number, lng: number): void {
    if (!this._map || !this._marker || !this._L) return;
    const latlng = this._L.latLng(lat, lng);
    this._marker.setLatLng(latlng);
    this._map.setView(latlng, this._map.getZoom());
  }
}
