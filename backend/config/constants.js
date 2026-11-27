// All business rules live here so they are easy to explain in an interview.

const VEHICLES = {
  bike: { key: 'bike', name: 'Moto', capacity: 1, baseFare: 15, perKm: 6, perMin: 0.8, minFare: 25, co2PerKm: 40, speedKmh: 28 },
  auto: { key: 'auto', name: 'Auto', capacity: 3, baseFare: 25, perKm: 9, perMin: 1, minFare: 40, co2PerKm: 75, speedKmh: 24 },
  car: { key: 'car', name: 'Cab', capacity: 4, baseFare: 40, perKm: 13, perMin: 1.5, minFare: 70, co2PerKm: 120, speedKmh: 26 },
  xl: { key: 'xl', name: 'Cab XL', capacity: 6, baseFare: 60, perKm: 18, perMin: 2, minFare: 110, co2PerKm: 190, speedKmh: 26 },
};

const VEHICLE_TYPES = Object.keys(VEHICLES);

const PROMOS = {
  FIRST50: { code: 'FIRST50', percent: 50, maxDiscount: 100, firstRideOnly: true, description: '50% off your first ride (up to ₹100)' },
  RIDE20: { code: 'RIDE20', percent: 20, maxDiscount: 60, firstRideOnly: false, description: '20% off any ride (up to ₹60)' },
  GATI10: { code: 'GATI10', percent: 10, maxDiscount: 40, firstRideOnly: false, description: '10% off, on us (up to ₹40)' },
};

const PREFERENCES = ['quiet', 'ac', 'luggage', 'pet'];

const ACTIVE_STATUSES = ['searching', 'accepted', 'arrived', 'ongoing'];

module.exports = {
  VEHICLES,
  VEHICLE_TYPES,
  PROMOS,
  PREFERENCES,
  ACTIVE_STATUSES,
  BOOKING_FEE: 5,
  TAX_RATE: 0.05,
  PLATFORM_COMMISSION: 0.15, // captains keep 85%
  CANCELLATION_FEE: 25,
  CANCELLATION_GRACE_SECONDS: 120,
  BASELINE_CO2_PER_KM: 170, // petrol sedan, used for "saved vs" comparisons
  MAX_TIP: 500,
};
