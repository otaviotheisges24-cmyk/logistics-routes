import type { Client } from '../types';

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function isMapsUrl(value: string): boolean {
  const trimmed = value.trim();
  return /^https?:\/\/(www\.)?(google\.com\/maps|maps\.google\.com|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(
    trimmed,
  );
}

export function extractCoordsFromText(
  text: string,
): { latitude: number; longitude: number } | null {
  const trimmed = text.trim();

  // Direct "lat, lng" input
  const directMatch = trimmed.match(/^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/);
  if (directMatch) {
    return {
      latitude: Number(directMatch[1]),
      longitude: Number(directMatch[2]),
    };
  }

  // Google Maps URL patterns like @-23.55,-46.63 or ?q=-23.55,-46.63
  const urlMatch = trimmed.match(/(?:@|q=|ll=)(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
  if (urlMatch) {
    return {
      latitude: Number(urlMatch[1]),
      longitude: Number(urlMatch[2]),
    };
  }

  return null;
}

/**
 * Generates the best Google Maps URL for a delivery driver.
 * - Direct Maps link (e.g. maps.app.goo.gl) -> opens that exact link in Google Maps app
 * - GPS coordinates -> opens Google Maps navigation directly to lat,lng
 * - Street address -> opens Google Maps navigation to the encoded address
 */
export function buildGoogleMapsUrl(
  client: Pick<Client, 'location' | 'latitude' | 'longitude'>,
): string {
  const location = client.location.trim();

  if (client.latitude !== null && client.longitude !== null) {
    const coords = `${client.latitude},${client.longitude}`;
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(coords)}`;
  }

  if (isMapsUrl(location)) {
    return location;
  }

  const extracted = extractCoordsFromText(location);
  if (extracted) {
    const coords = `${extracted.latitude},${extracted.longitude}`;
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(coords)}`;
  }

  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location)}`;
}

/**
 * Generates the official Waze navigation deep link.
 * Opens directly in the Waze mobile app with turn-by-turn navigation ready.
 */
export function buildWazeUrl(
  client: Pick<Client, 'location' | 'latitude' | 'longitude'>,
): string {
  if (client.latitude !== null && client.longitude !== null) {
    return `https://waze.com/ul?ll=${client.latitude},${client.longitude}&navigate=yes`;
  }

  const extracted = extractCoordsFromText(client.location);
  if (extracted) {
    return `https://waze.com/ul?ll=${extracted.latitude},${extracted.longitude}&navigate=yes`;
  }

  return `https://waze.com/ul?q=${encodeURIComponent(client.location.trim())}&navigate=yes`;
}

export const MAX_ROUTE_STOPS = 10;

function getStopQueryParam(
  client: Pick<Client, 'location' | 'latitude' | 'longitude'>,
): string {
  if (client.latitude !== null && client.longitude !== null) {
    return `${client.latitude},${client.longitude}`;
  }
  const extracted = extractCoordsFromText(client.location);
  if (extracted) {
    return `${extracted.latitude},${extracted.longitude}`;
  }
  return client.location.trim();
}

/**
 * Generates a Google Maps multi-stop driving route URL (stops A -> B -> C ...).
 * Origin is omitted so Google Maps automatically starts from the driver's current GPS position.
 */
export function buildMultiStopGoogleMapsUrl(
  stops: Array<Pick<Client, 'location' | 'latitude' | 'longitude'>>,
): string {
  if (stops.length === 0) return 'https://www.google.com/maps';
  if (stops.length === 1) return buildGoogleMapsUrl(stops[0]);

  const limited = stops.slice(0, MAX_ROUTE_STOPS);
  const destination = getStopQueryParam(limited[limited.length - 1]);
  const waypoints = limited
    .slice(0, -1)
    .map(getStopQueryParam)
    .join('|');

  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&waypoints=${encodeURIComponent(waypoints)}&travelmode=driving`;
}

export function formatPhoneBR(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function buildPhoneCallUrl(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return `tel:${digits}`;
}

export function buildWhatsAppUrl(phone: string, clientName: string): string {
  const digits = phone.replace(/\D/g, '');
  const withCountry = digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`;
  const text = encodeURIComponent(`Olá ${clientName}, sou o motorista da entrega.`);
  return `https://wa.me/${withCountry}?text=${text}`;
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
): Promise<string | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=pt-BR`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data = (await response.json()) as {
      display_name?: string;
      address?: {
        road?: string;
        house_number?: string;
        suburb?: string;
        neighbourhood?: string;
        city?: string;
        town?: string;
        village?: string;
        state?: string;
      };
    };

    const addr = data.address;
    if (addr) {
      const street = [addr.road, addr.house_number].filter(Boolean).join(', ');
      const district = addr.suburb || addr.neighbourhood;
      const city = addr.city || addr.town || addr.village;
      const parts = [street, district, city, addr.state].filter(Boolean);
      if (parts.length > 0) {
        return parts.join(' - ');
      }
    }

    return data.display_name ?? null;
  } catch {
    return null;
  }
}

export function getCurrentGpsPosition(): Promise<{
  latitude: number;
  longitude: number;
}> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Seu navegador não suporta GPS/geolocalização.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new Error(
              'Permissão de localização negada. Ative o GPS e permita o acesso no navegador.',
            ),
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          reject(new Error('Não foi possível obter o sinal de GPS agora.'));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Tempo esgotado ao buscar o GPS. Tente novamente.'));
        } else {
          reject(new Error('Erro ao capturar localização atual.'));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      },
    );
  });
}
