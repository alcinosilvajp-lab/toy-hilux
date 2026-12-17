import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  APIProvider,
  Map as GoogleMap,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Crosshair,
  Download,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
  Route as RouteIcon,
  Search,
  TrafficCone,
  WifiOff,
  X,
} from 'lucide-react';
import { ParaibaOfflineMap } from './ParaibaOfflineMap';

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];
const DEFAULT_JOAO_PESSOA: google.maps.LatLngLiteral = {
  lat: -7.1195,
  lng: -34.845,
};

interface DestinationTarget {
  name: string;
  address: string;
  position: google.maps.LatLngLiteral;
}

interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
}

function isQuotaError(err: unknown): boolean {
  if (!err) return false;
  const text =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === 'string'
        ? err
        : JSON.stringify(err);
  return /429|RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|OverQuotaMapError|QuotaExceededError/i.test(
    text
  );
}

function notifyQuotaIfNeeded(err: unknown) {
  if (isQuotaError(err)) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
  }
  return `${Math.round(meters)} m`;
}

function formatDuration(millis: number): string {
  const totalMin = Math.max(1, Math.round(millis / 60000));
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

/** Manages the native Google Maps TrafficLayer cleanly via useRef */
const TrafficOverlay: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const map = useMap();
  const trafficLayerRef = useRef<google.maps.TrafficLayer | null>(null);

  useEffect(() => {
    if (!map) return;

    if (enabled) {
      if (!trafficLayerRef.current) {
        trafficLayerRef.current = new google.maps.TrafficLayer();
      }
      trafficLayerRef.current.setMap(map);
    } else if (trafficLayerRef.current) {
      trafficLayerRef.current.setMap(null);
    }

    return () => {
      if (trafficLayerRef.current) {
        trafficLayerRef.current.setMap(null);
      }
    };
  }, [map, enabled]);

  return null;
};

/** Computes and renders modern Routes API polylines via routesLib.Route.computeRoutes */
interface HiluxRouteLayerProps {
  origin: google.maps.LatLngLiteral;
  destination: DestinationTarget | null;
  onRouteSummary: (summary: RouteSummary | null) => void;
  onRouteLoading: (loading: boolean) => void;
  onRouteError: (error: string | null) => void;
}

type ComputeRoutesPromise = ReturnType<
  typeof google.maps.routes.Route.computeRoutes
>;

const HiluxRouteLayer: React.FC<HiluxRouteLayerProps> = ({
  origin,
  destination,
  onRouteSummary,
  onRouteLoading,
  onRouteError,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(
    null
  );

  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const onRouteSummaryRef = useRef(onRouteSummary);
  const onRouteLoadingRef = useRef(onRouteLoading);
  const onRouteErrorRef = useRef(onRouteError);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    onRouteSummaryRef.current = onRouteSummary;
    onRouteLoadingRef.current = onRouteLoading;
    onRouteErrorRef.current = onRouteError;
  });

  const originKey = `${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}`;
  const destKey = destination
    ? `${destination.position.lat.toFixed(5)},${destination.position.lng.toFixed(5)}`
    : '';

  useEffect(() => {
    if (!destKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onRouteSummaryRef.current(null);
      onRouteErrorRef.current(null);
      onRouteLoadingRef.current(false);
      return;
    }

    if (!routesLib || !map) {
      return;
    }

    const requestKey = `${originKey}->${destKey}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      onRouteLoadingRef.current(false);
      return;
    }

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: ComputeRoutesPromise;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const currentDest = destinationRef.current;
      if (!currentDest) return;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: originRef.current.lat, lng: originRef.current.lng },
        destination: {
          lat: currentDest.position.lat,
          lng: currentDest.position.lng,
        },
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onRouteErrorRef.current(null);
    onRouteLoadingRef.current(true);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onRouteLoadingRef.current(false);

        if (!routes || routes.length === 0) {
          onRouteSummaryRef.current(null);
          onRouteErrorRef.current('Nenhuma rota rodoviária encontrada.');
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#EB0A1E',
            strokeOpacity: 0.95,
            strokeWeight: 6,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 44);
        }

        onRouteSummaryRef.current({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onRouteLoadingRef.current(false);
        onRouteSummaryRef.current(null);
        notifyQuotaIfNeeded(err);
        onRouteErrorRef.current(
          'Não foi possível calcular a rota agora. Tente outro destino.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
};

/** Handles smooth map pan/zoom when user clicks Recenter or acquires GPS fix */
const MapCameraBridge: React.FC<{
  panTarget: { lat: number; lng: number; zoom?: number; seq: number } | null;
}> = ({ panTarget }) => {
  const map = useMap();
  const lastSeqRef = useRef(0);

  useEffect(() => {
    if (!map || !panTarget || panTarget.seq === lastSeqRef.current) return;
    lastSeqRef.current = panTarget.seq;
    map.panTo({ lat: panTarget.lat, lng: panTarget.lng });
    if (panTarget.zoom) {
      map.setZoom(panTarget.zoom);
    }
  }, [map, panTarget]);

  return null;
};

/** Modern Places API (New) destination autocomplete using AutocompleteSuggestion + SessionToken */
interface DestinationSearchOverlayProps {
  vehiclePosition: google.maps.LatLngLiteral;
  expanded: boolean;
  onSelectDestination: (dest: DestinationTarget) => void;
  onClearDestination: () => void;
  activeDestination: DestinationTarget | null;
}

const DestinationSearchOverlay: React.FC<DestinationSearchOverlayProps> = ({
  vehiclePosition,
  expanded,
  onSelectDestination,
  onClearDestination,
  activeDestination,
}) => {
  const placesLib = useMapsLibrary('places');

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const biasRef = useRef(vehiclePosition);

  useEffect(() => {
    biasRef.current = vehiclePosition;
  }, [vehiclePosition]);

  const trimmed = query.trim();
  const biasKey = `${vehiclePosition.lat.toFixed(2)},${vehiclePosition.lng.toFixed(2)}`;

  useEffect(() => {
    if (!placesLib) return;

    if (trimmed.length < 2) {
      lastFetchedKeyRef.current = null;
      setSuggestions([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    const requestKey = `${trimmed}::${biasKey}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      const request: google.maps.places.AutocompleteRequest = {
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        includedRegionCodes: ['br'],
        locationBias: {
          center: { lat: biasRef.current.lat, lng: biasRef.current.lng },
          radius: 50000,
        },
      };

      setIsSearching(true);
      setSearchError(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions(request)
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res.suggestions.slice(0, 5));
          setIsSearching(false);
          setIsDropdownOpen(true);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          setSuggestions([]);
          setIsSearching(false);
          notifyQuotaIfNeeded(err);
          setSearchError('Busca indisponível no momento.');
        });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed && lastFetchedKeyRef.current === requestKey) {
        lastFetchedKeyRef.current = null;
        setIsSearching(false);
      }
    };
  }, [placesLib, trimmed, biasKey]);

  const handlePickSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;

      const place = suggestion.placePrediction.toPlace();
      setIsSearching(true);
      setSearchError(null);

      try {
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location'],
        });

        const loc = place.location;
        if (loc) {
          onSelectDestination({
            name: place.displayName || suggestion.placePrediction.text.text,
            address:
              place.formattedAddress || suggestion.placePrediction.text.text,
            position: { lat: loc.lat(), lng: loc.lng() },
          });
          setQuery(place.displayName || suggestion.placePrediction.text.text);
          setSuggestions([]);
          setIsDropdownOpen(false);
        }
      } catch (err: unknown) {
        notifyQuotaIfNeeded(err);
        setSearchError('Erro ao carregar detalhes do destino.');
      } finally {
        sessionTokenRef.current = null;
        lastFetchedKeyRef.current = null;
        setIsSearching(false);
      }
    },
    [placesLib, onSelectDestination]
  );

  const handleClear = () => {
    setQuery('');
    setSuggestions([]);
    setSearchError(null);
    setIsDropdownOpen(false);
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    onClearDestination();
  };

  return (
    <div className={`relative ${expanded ? 'w-full max-w-[440px]' : 'w-full max-w-[270px]'}`}>
      <div className="flex items-center bg-[#090B10]/94 border border-[#2C313E] focus-within:border-[#EB0A1E] transition-colors">
        <Search className="w-3.5 h-3.5 text-zinc-400 ml-2.5 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsDropdownOpen(true);
          }}
          onFocus={() => {
            if (suggestions.length > 0) setIsDropdownOpen(true);
          }}
          placeholder="Ir para (ex: Tambaú, Campina Grande)..."
          className="w-full min-h-[36px] bg-transparent px-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
        />
        {isSearching && (
          <Loader2 className="w-3.5 h-3.5 text-[#EB0A1E] animate-spin mr-2 shrink-0" />
        )}
        {(query || activeDestination) && !isSearching && (
          <button
            type="button"
            onClick={handleClear}
            className="min-w-[32px] min-h-[34px] flex items-center justify-center text-zinc-400 hover:text-white"
            aria-label="Limpar destino"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {searchError && (
        <div className="mt-1 px-2.5 py-1.5 bg-[#1B0E11]/95 border border-[#EB0A1E]/70 text-[11px] text-zinc-200">
          {searchError}
        </div>
      )}

      {isDropdownOpen && suggestions.length > 0 && (
        <ul className="mt-1 bg-[#0B0D13]/98 border border-[#2C313E] shadow-2xl max-h-48 overflow-y-auto divide-y divide-[#1D2029]">
          {suggestions.map((suggestion) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || pred.text.text}>
                <button
                  type="button"
                  onClick={() => {
                    void handlePickSuggestion(suggestion);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#191C25] flex items-start gap-2 transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#EB0A1E] mt-0.5 shrink-0" />
                  <span className="text-xs text-zinc-100 leading-snug line-clamp-2">
                    {pred.text.text}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

/** Inner Google Maps view rendered inside APIProvider */
interface GoogleMapInnerProps {
  speed: number;
  expanded: boolean;
  onToggleExpand: () => void;
  onSwitchToOffline: () => void;
  onOpenOfflineManager: () => void;
}

const GoogleMapInner: React.FC<GoogleMapInnerProps> = ({
  speed,
  expanded,
  onToggleExpand,
  onSwitchToOffline,
  onOpenOfflineManager,
}) => {
  const apiStatus = useApiLoadingStatus();
  const [vehiclePosition, setVehiclePosition] =
    useState<google.maps.LatLngLiteral>(DEFAULT_JOAO_PESSOA);
  const [gpsActive, setGpsActive] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsNote, setGpsNote] = useState<string | null>(null);

  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [trafficOn, setTrafficOn] = useState(true);
  const [destination, setDestination] = useState<DestinationTarget | null>(null);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [panTarget, setPanTarget] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
    seq: number;
  } | null>(null);

  const triggerPan = useCallback((lat: number, lng: number, zoom?: number) => {
    setPanTarget((prev) => ({ lat, lng, zoom, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const handleRequestGps = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGpsNote('GPS do navegador indisponível. Usando João Pessoa, PB.');
      return;
    }
    setGpsLoading(true);
    setGpsNote(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextPos = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setVehiclePosition(nextPos);
        setGpsActive(true);
        setGpsLoading(false);
        triggerPan(nextPos.lat, nextPos.lng, 15);
      },
      () => {
        setGpsLoading(false);
        setGpsActive(false);
        setGpsNote('Permissão GPS negada · Posição mantida em João Pessoa, PB');
        triggerPan(DEFAULT_JOAO_PESSOA.lat, DEFAULT_JOAO_PESSOA.lng, 13);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 }
    );
  }, [triggerPan]);

  const handleSelectDestination = useCallback((dest: DestinationTarget) => {
    setDestination(dest);
    setRouteError(null);
  }, []);

  const handleClearDestination = useCallback(() => {
    setDestination(null);
    setRouteSummary(null);
    setRouteError(null);
    triggerPan(vehiclePosition.lat, vehiclePosition.lng, 14);
  }, [triggerPan, vehiclePosition.lat, vehiclePosition.lng]);

  if (
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="w-full h-full bg-[#0C0E13] flex flex-col items-center justify-center p-4 text-center gap-2.5">
        <AlertTriangle className="w-6 h-6 text-[#EB0A1E]" />
        <p className="text-xs text-zinc-200 max-w-xs">
          Não foi possível conectar ao Google Maps agora. Você pode alternar para o mapa offline da Paraíba.
        </p>
        <button
          type="button"
          onClick={onSwitchToOffline}
          className="min-h-[36px] px-3.5 bg-[#EB0A1E] hover:bg-[#C90819] text-xs font-bold text-white flex items-center gap-1.5"
        >
          <WifiOff className="w-3.5 h-3.5" />
          Usar Mapa Offline PB
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        colorScheme="DARK"
        defaultCenter={DEFAULT_JOAO_PESSOA}
        defaultZoom={13}
        mapTypeId={mapTypeId}
        gestureHandling="greedy"
        disableDefaultUI={true}
        internalUsageAttributionIds={ATTRIBUTION_IDS}
        className="w-full h-full"
      >
        <TrafficOverlay enabled={trafficOn} />
        <MapCameraBridge panTarget={panTarget} />

        {/* Live Hilux SRV 2013 Position Marker */}
        <AdvancedMarker
          position={vehiclePosition}
          title={gpsActive ? 'Toyota Hilux SRV 2013 (GPS Ativo)' : 'Toyota Hilux SRV 2013 · João Pessoa, PB'}
        >
          <div className="relative flex items-center justify-center">
            <span className="absolute w-9 h-9 rounded-full bg-[#EB0A1E]/28 animate-ping" />
            <div className="relative w-7 h-7 rounded-full bg-[#0A0B0E] border-2 border-[#EB0A1E] shadow-[0_0_12px_rgba(235,10,30,0.8)] flex items-center justify-center">
              <Navigation className="w-3.5 h-3.5 text-[#EB0A1E] fill-[#EB0A1E]" />
            </div>
          </div>
        </AdvancedMarker>

        {/* Active Route Destination Marker */}
        {destination && (
          <AdvancedMarker position={destination.position} title={destination.name}>
            <div className="flex flex-col items-center">
              <div className="bg-[#0B0D13] border border-[#EB0A1E] px-2 py-0.5 text-[10px] font-bold text-white shadow-lg max-w-[140px] truncate mb-0.5">
                {destination.name}
              </div>
              <div className="w-6 h-6 bg-[#EB0A1E] border-2 border-white flex items-center justify-center shadow-lg">
                <MapPin className="w-3.5 h-3.5 text-white" />
              </div>
            </div>
          </AdvancedMarker>
        )}

        {/* Modern Routes API Layer */}
        <HiluxRouteLayer
          origin={vehiclePosition}
          destination={destination}
          onRouteSummary={setRouteSummary}
          onRouteLoading={setRouteLoading}
          onRouteError={setRouteError}
        />
      </GoogleMap>

      {/* TOP OVERLAY BAR: Places Search + Automotive Mode Controls */}
      <div className="absolute top-2 left-2 right-2 z-20 flex items-start justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex-1 min-w-0">
          <DestinationSearchOverlay
            vehiclePosition={vehiclePosition}
            expanded={expanded}
            onSelectDestination={handleSelectDestination}
            onClearDestination={handleClearDestination}
            activeDestination={destination}
          />
        </div>

        <div className="pointer-events-auto flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleRequestGps}
            title="Usar minha localização GPS"
            className={`min-w-[36px] min-h-[36px] px-2 border text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors ${
              gpsActive
                ? 'bg-[#EB0A1E] border-[#EB0A1E] text-white'
                : 'bg-[#090B10]/92 border-[#2C313E] text-zinc-200 hover:border-zinc-400'
            }`}
          >
            {gpsLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Crosshair className="w-3.5 h-3.5" />
            )}
            {expanded && <span>GPS</span>}
          </button>

          <button
            type="button"
            onClick={() => setTrafficOn((t) => !t)}
            title="Alternar camada de trânsito ao vivo"
            className={`min-w-[36px] min-h-[36px] px-2 border text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors ${
              trafficOn
                ? 'bg-[#181B24]/95 border-[#EB0A1E] text-white'
                : 'bg-[#090B10]/92 border-[#2C313E] text-zinc-400 hover:text-white'
            }`}
          >
            <TrafficCone className="w-3.5 h-3.5 text-[#EB0A1E]" />
            {expanded && <span>Trânsito</span>}
          </button>

          <button
            type="button"
            onClick={() =>
              setMapTypeId((m) => (m === 'roadmap' ? 'hybrid' : 'roadmap'))
            }
            title="Alternar Mapa / Satélite"
            className="min-w-[36px] min-h-[36px] px-2 bg-[#090B10]/92 border border-[#2C313E] hover:border-zinc-400 text-[11px] font-semibold text-zinc-200 flex items-center justify-center gap-1 transition-colors"
          >
            <Layers className="w-3.5 h-3.5" />
            {expanded && <span>{mapTypeId === 'roadmap' ? 'Satélite' : 'Mapa'}</span>}
          </button>

          <button
            type="button"
            onClick={onOpenOfflineManager}
            title="Baixar mapas completos para uso 100% offline"
            className="min-h-[36px] px-2 bg-[#090B10]/92 border border-[#EB0A1E]/75 hover:bg-[#210D11] text-[10px] font-bold text-white flex items-center gap-1 transition-colors"
          >
            <Download className="w-3 h-3 text-[#EB0A1E]" />
            <span className="hidden sm:inline">Baixar Off</span>
          </button>

          <button
            type="button"
            onClick={onSwitchToOffline}
            title="Alternar para Mapa Offline"
            className="min-h-[36px] px-2 bg-[#090B10]/92 border border-[#2C313E] hover:border-zinc-400 text-[10px] font-bold text-zinc-300 flex items-center gap-1 transition-colors"
          >
            <WifiOff className="w-3 h-3" />
            <span className="hidden sm:inline">Offline</span>
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            title={expanded ? 'Voltar ao painel dividido' : 'Expandir Google Maps em tela cheia'}
            className="min-w-[36px] min-h-[36px] px-2 bg-[#EB0A1E] hover:bg-[#C90819] text-white flex items-center justify-center gap-1 text-[11px] font-bold transition-colors"
          >
            {expanded ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Painel</span>
              </>
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* BOTTOM OVERLAY: Active Route Telemetry OR Speed/Location Strip */}
      <div className="absolute bottom-2 left-2 right-2 z-20 flex items-end justify-between gap-2 pointer-events-none">
        {destination ? (
          <div className="pointer-events-auto bg-[#090B10]/94 border border-[#EB0A1E] px-3 py-2 flex items-center gap-3 max-w-[78%] shadow-xl">
            <RouteIcon className="w-4 h-4 text-[#EB0A1E] shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                {destination.name}
              </div>
              <div className="text-[11px] text-zinc-300 font-mono-num flex items-center gap-2">
                {routeLoading && <span>Calculando rota...</span>}
                {routeError && <span className="text-[#FF6B78]">{routeError}</span>}
                {routeSummary && !routeLoading && (
                  <>
                    <span className="text-white font-bold">
                      {formatDuration(routeSummary.durationMillis)}
                    </span>
                    <span className="text-zinc-400">·</span>
                    <span>{formatDistance(routeSummary.distanceMeters)}</span>
                  </>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleClearDestination}
              className="min-w-[30px] min-h-[30px] bg-[#191C24] hover:bg-[#EB0A1E] text-white flex items-center justify-center shrink-0 transition-colors"
              aria-label="Encerrar rota"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="bg-[#090B10]/88 border border-[#272B36] px-2.5 py-1 text-[10px] text-zinc-300 truncate max-w-[68%]">
            {gpsNote ||
              (gpsActive
                ? 'Google Maps · GPS ao vivo ativo'
                : 'Google Maps · João Pessoa, PB (toque no alvo para GPS)')}
          </div>
        )}

        {/* Speedometer HUD Tag */}
        <div className="bg-[#090B10]/94 border border-[#2C313E] px-2.5 py-1 text-right shrink-0">
          <div className="font-mono-num text-sm font-extrabold text-white leading-none">
            {speed}
          </div>
          <div className="text-[9px] font-semibold tracking-wider text-zinc-400 uppercase">
            km/h
          </div>
        </div>
      </div>
    </div>
  );
};

export interface HiluxGoogleMapsPanelProps {
  speed: number;
  installedMaps: string[];
  highlighted: boolean;
  expanded: boolean;
  onToggleExpand: () => void;
  onToggleInstallMap: (regionId: string) => void;
  onOpenOfflineManager: () => void;
  mode: 'google' | 'offline';
  onChangeMode: (mode: 'google' | 'offline') => void;
}

export const HiluxGoogleMapsPanel: React.FC<HiluxGoogleMapsPanelProps> = ({
  speed,
  installedMaps,
  highlighted,
  expanded,
  onToggleExpand,
  onToggleInstallMap,
  onOpenOfflineManager,
  mode,
  onChangeMode,
}) => {
  const hasApiKey = GOOGLE_MAPS_API_KEY.length > 0;

  if (mode === 'offline' || !hasApiKey) {
    return (
      <div
        className={
          expanded
            ? 'absolute inset-0 z-40 bg-[#0A0B0F] flex flex-col'
            : 'relative shrink-0'
        }
      >
        <ParaibaOfflineMap
          speed={speed}
          installedMaps={installedMaps}
          highlighted={highlighted}
          expanded={expanded}
          onToggleExpand={onToggleExpand}
          onOpenOfflineManager={onOpenOfflineManager}
          onToggleInstallMap={onToggleInstallMap}
        />
        {hasApiKey && (
          <button
            type="button"
            onClick={() => onChangeMode('google')}
            className="absolute bottom-2.5 right-36 z-20 min-h-[34px] px-2.5 bg-[#12151C]/95 hover:bg-[#EB0A1E] border border-[#EB0A1E] text-[11px] font-bold text-white flex items-center gap-1.5 shadow-lg transition-colors"
          >
            <Navigation className="w-3 h-3" />
            Online
          </button>
        )}
      </div>
    );
  }

  return (
    <section
      aria-label="Navegação Google Maps"
      className={
        expanded
          ? 'absolute inset-0 z-40 bg-[#0A0B0F] flex flex-col'
          : `relative w-full h-[236px] shrink-0 bg-[#0A0B0F] border-b ${
              highlighted ? 'border-[#EB0A1E]' : 'border-[#232630]'
            } overflow-hidden`
      }
    >
      <APIProvider
        apiKey={GOOGLE_MAPS_API_KEY}
        language="pt-BR"
        region="BR"
      >
        <div className="w-full h-full flex-1 min-h-0">
          <GoogleMapInner
            speed={speed}
            expanded={expanded}
            onToggleExpand={onToggleExpand}
            onOpenOfflineManager={onOpenOfflineManager}
            onSwitchToOffline={() => {
              onChangeMode('offline');
            }}
          />
        </div>
      </APIProvider>
    </section>
  );
};
