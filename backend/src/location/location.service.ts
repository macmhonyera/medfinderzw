import { Injectable } from '@nestjs/common';

export interface BoundingBox {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

/**
 * Geo-calculation utilities shared across modules.
 *
 * No external map API is used — all calculations are pure math.
 * The Haversine formula is kept here so the raw SQL in SearchService
 * and the JS fallback both use the same implementation.
 */
@Injectable()
export class LocationService {
  private static readonly EARTH_RADIUS_KM = 6371;

  /**
   * Compute a lat/lng bounding box for a centre point and radius.
   * Used as a cheap PostgreSQL WHERE pre-filter before the Haversine
   * calculation to avoid a full table scan.
   */
  boundingBox(lat: number, lng: number, radiusKm: number): BoundingBox {
    // Convert arc-length to degrees (not radians) because the DB stores lat/lng in degrees.
    // latDelta = (radiusKm / R) * (180/π)
    const RAD_TO_DEG = 180 / Math.PI;
    const latDelta =
      (radiusKm / LocationService.EARTH_RADIUS_KM) * RAD_TO_DEG;
    const lngDelta =
      (radiusKm /
        (LocationService.EARTH_RADIUS_KM *
          Math.cos((lat * Math.PI) / 180))) *
      RAD_TO_DEG;

    return {
      minLat: lat - latDelta,
      maxLat: lat + latDelta,
      minLng: lng - lngDelta,
      maxLng: lng + lngDelta,
    };
  }

  /**
   * Haversine great-circle distance between two coordinate pairs.
   * Returns distance in kilometres, rounded to 2 decimal places.
   */
  distanceKm(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ): number {
    const R = LocationService.EARTH_RADIUS_KM;
    const dLat = this.toRad(lat2 - lat1);
    const dLng = this.toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 100) / 100;
  }

  private toRad(deg: number): number {
    return (deg * Math.PI) / 180;
  }
}
