import { normalizeLocationName } from './validate.js';

export const DUPLICATE_NAME = 'You already have a location with that name';

/** Validate and normalise a location create/update body. Returns { error } or { values }. */
export function parseLocationBody(body) {
  if (typeof body.name !== 'string' || body.name.length > 100) {
    return { error: 'Name is required and must be up to 100 characters' };
  }
  const name = normalizeLocationName(body.name);
  if (!name) return { error: 'Name is required' };

  const { address, lat, lng, radius } = body;
  const latVal = lat !== undefined && lat !== '' && lat !== null ? parseFloat(lat) : 0;
  const lngVal = lng !== undefined && lng !== '' && lng !== null ? parseFloat(lng) : 0;
  const radiusVal = radius !== undefined && radius !== '' && radius !== null ? parseInt(radius, 10) : 100;
  if (isNaN(latVal) || latVal < -90 || latVal > 90) return { error: 'Invalid latitude (must be between -90 and 90)' };
  if (isNaN(lngVal) || lngVal < -180 || lngVal > 180) return { error: 'Invalid longitude (must be between -180 and 180)' };
  if (isNaN(radiusVal) || radiusVal < 1 || radiusVal > 100000) return { error: 'Invalid radius (must be between 1 and 100000 meters)' };

  const cleanAddress = typeof address === 'string' ? address.trim() : '';
  return { values: { name, address: cleanAddress, lat: latVal, lng: lngVal, radius: radiusVal } };
}
