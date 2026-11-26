const GOOGLE_GEOCODING_URL =
  "https://maps.googleapis.com/maps/api/geocode/json";

export const geocodeAddressService = async (address) => {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    const error = new Error("Geocoding is not configured");
    error.statusCode = 503;
    throw error;
  }

  const url = new URL(GOOGLE_GEOCODING_URL);

  url.searchParams.set("address", address);
  url.searchParams.set("key", apiKey);

  let response;

  try {
    response = await fetch(url);
  } catch {
    const error = new Error("Unable to connect to geocoding provider");
    error.statusCode = 502;
    throw error;
  }

  if (!response.ok) {
    const error = new Error("Geocoding provider unavailable");
    error.statusCode = 502;
    throw error;
  }

  const payload = await response.json();

  if (payload.status !== "OK" || !payload.results?.length) {
    const error = new Error("Address could not be located");
    error.statusCode = 422;
    error.providerStatus = payload.status;
    throw error;
  }

  const firstResult = payload.results[0];

  return {
    formatted_address: firstResult.formatted_address,
    coordinates: {
      lat: firstResult.geometry.location.lat,
      lng: firstResult.geometry.location.lng,
    },
    placeId: firstResult.place_id,
  };
};
