const AVERAGE_URBAN_SPEED_KMH = 22;

function haversineDistanceKm([lng1, lat1], [lng2, lat2]) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function estimateEtaMinutes(fromCoords, toCoords, speedKmh) {
  const distanceKm = haversineDistanceKm(fromCoords, toCoords);
  const speed = speedKmh && speedKmh > 3 ? speedKmh : AVERAGE_URBAN_SPEED_KMH;
  const hours = distanceKm / speed;
  return { distanceKm: Number(distanceKm.toFixed(2)), etaMinutes: Math.max(1, Math.round(hours * 60)) };
}

module.exports = { haversineDistanceKm, estimateEtaMinutes };
