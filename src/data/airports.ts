export type Airport = {
  iata: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
};

// Major international airports worldwide + major US airports
export const AIRPORTS: Airport[] = [
  // North America - USA
  { iata: "ATL", name: "Hartsfield–Jackson Atlanta International", city: "Atlanta", country: "USA", lat: 33.6407, lng: -84.4277 },
  { iata: "LAX", name: "Los Angeles International", city: "Los Angeles", country: "USA", lat: 33.9416, lng: -118.4085 },
  { iata: "ORD", name: "O'Hare International", city: "Chicago", country: "USA", lat: 41.9742, lng: -87.9073 },
  { iata: "DFW", name: "Dallas/Fort Worth International", city: "Dallas", country: "USA", lat: 32.8998, lng: -97.0403 },
  { iata: "DEN", name: "Denver International", city: "Denver", country: "USA", lat: 39.8561, lng: -104.6737 },
  { iata: "JFK", name: "John F. Kennedy International", city: "New York", country: "USA", lat: 40.6413, lng: -73.7781 },
  { iata: "SFO", name: "San Francisco International", city: "San Francisco", country: "USA", lat: 37.6213, lng: -122.379 },
  { iata: "SEA", name: "Seattle–Tacoma International", city: "Seattle", country: "USA", lat: 47.4502, lng: -122.3088 },
  { iata: "LAS", name: "Harry Reid International", city: "Las Vegas", country: "USA", lat: 36.084, lng: -115.1537 },
  { iata: "MCO", name: "Orlando International", city: "Orlando", country: "USA", lat: 28.4312, lng: -81.3081 },
  { iata: "MIA", name: "Miami International", city: "Miami", country: "USA", lat: 25.7959, lng: -80.287 },
  { iata: "CLT", name: "Charlotte Douglas International", city: "Charlotte", country: "USA", lat: 35.214, lng: -80.9431 },
  { iata: "PHX", name: "Phoenix Sky Harbor International", city: "Phoenix", country: "USA", lat: 33.4342, lng: -112.0116 },
  { iata: "EWR", name: "Newark Liberty International", city: "Newark", country: "USA", lat: 40.6895, lng: -74.1745 },
  { iata: "IAH", name: "George Bush Intercontinental", city: "Houston", country: "USA", lat: 29.9902, lng: -95.3368 },
  { iata: "BOS", name: "Boston Logan International", city: "Boston", country: "USA", lat: 42.3656, lng: -71.0096 },
  { iata: "MSP", name: "Minneapolis–Saint Paul International", city: "Minneapolis", country: "USA", lat: 44.882, lng: -93.2218 },
  { iata: "DTW", name: "Detroit Metropolitan", city: "Detroit", country: "USA", lat: 42.2162, lng: -83.3554 },
  { iata: "PHL", name: "Philadelphia International", city: "Philadelphia", country: "USA", lat: 39.8729, lng: -75.2437 },
  { iata: "LGA", name: "LaGuardia", city: "New York", country: "USA", lat: 40.7769, lng: -73.874 },
  { iata: "FLL", name: "Fort Lauderdale–Hollywood International", city: "Fort Lauderdale", country: "USA", lat: 26.0726, lng: -80.1527 },
  { iata: "BWI", name: "Baltimore/Washington International", city: "Baltimore", country: "USA", lat: 39.1754, lng: -76.6683 },
  { iata: "IAD", name: "Washington Dulles International", city: "Washington D.C.", country: "USA", lat: 38.9531, lng: -77.4565 },
  { iata: "DCA", name: "Ronald Reagan Washington National", city: "Washington D.C.", country: "USA", lat: 38.8512, lng: -77.0402 },
  { iata: "SLC", name: "Salt Lake City International", city: "Salt Lake City", country: "USA", lat: 40.7899, lng: -111.9791 },
  { iata: "SAN", name: "San Diego International", city: "San Diego", country: "USA", lat: 32.7338, lng: -117.1933 },
  { iata: "TPA", name: "Tampa International", city: "Tampa", country: "USA", lat: 27.9755, lng: -82.5332 },
  { iata: "PDX", name: "Portland International", city: "Portland", country: "USA", lat: 45.5898, lng: -122.5951 },
  { iata: "HNL", name: "Daniel K. Inouye International", city: "Honolulu", country: "USA", lat: 21.3187, lng: -157.9224 },
  { iata: "ANC", name: "Ted Stevens Anchorage International", city: "Anchorage", country: "USA", lat: 61.1744, lng: -149.9961 },
  { iata: "AUS", name: "Austin–Bergstrom International", city: "Austin", country: "USA", lat: 30.1975, lng: -97.6664 },
  { iata: "BNA", name: "Nashville International", city: "Nashville", country: "USA", lat: 36.1263, lng: -86.6774 },

  // Canada
  { iata: "YYZ", name: "Toronto Pearson International", city: "Toronto", country: "Canada", lat: 43.6777, lng: -79.6248 },
  { iata: "YVR", name: "Vancouver International", city: "Vancouver", country: "Canada", lat: 49.1939, lng: -123.1844 },
  { iata: "YUL", name: "Montréal–Trudeau International", city: "Montreal", country: "Canada", lat: 45.4706, lng: -73.7408 },
  { iata: "YYC", name: "Calgary International", city: "Calgary", country: "Canada", lat: 51.1215, lng: -114.0076 },

  // Mexico & Latin America
  { iata: "MEX", name: "Mexico City International", city: "Mexico City", country: "Mexico", lat: 19.4361, lng: -99.0719 },
  { iata: "CUN", name: "Cancún International", city: "Cancun", country: "Mexico", lat: 21.0365, lng: -86.8771 },
  { iata: "GRU", name: "São Paulo–Guarulhos International", city: "São Paulo", country: "Brazil", lat: -23.4356, lng: -46.4731 },
  { iata: "GIG", name: "Rio de Janeiro–Galeão", city: "Rio de Janeiro", country: "Brazil", lat: -22.8089, lng: -43.2436 },
  { iata: "EZE", name: "Ministro Pistarini International", city: "Buenos Aires", country: "Argentina", lat: -34.8222, lng: -58.5358 },
  { iata: "SCL", name: "Santiago International", city: "Santiago", country: "Chile", lat: -33.393, lng: -70.7858 },
  { iata: "BOG", name: "El Dorado International", city: "Bogotá", country: "Colombia", lat: 4.7016, lng: -74.1469 },
  { iata: "LIM", name: "Jorge Chávez International", city: "Lima", country: "Peru", lat: -12.0219, lng: -77.1143 },
  { iata: "PTY", name: "Tocumen International", city: "Panama City", country: "Panama", lat: 9.0714, lng: -79.3835 },

  // Europe
  { iata: "LHR", name: "London Heathrow", city: "London", country: "UK", lat: 51.47, lng: -0.4543 },
  { iata: "LGW", name: "London Gatwick", city: "London", country: "UK", lat: 51.1537, lng: -0.1821 },
  { iata: "CDG", name: "Charles de Gaulle", city: "Paris", country: "France", lat: 49.0097, lng: 2.5479 },
  { iata: "ORY", name: "Paris Orly", city: "Paris", country: "France", lat: 48.7233, lng: 2.3794 },
  { iata: "AMS", name: "Amsterdam Schiphol", city: "Amsterdam", country: "Netherlands", lat: 52.3105, lng: 4.7683 },
  { iata: "FRA", name: "Frankfurt am Main", city: "Frankfurt", country: "Germany", lat: 50.0379, lng: 8.5622 },
  { iata: "MUC", name: "Munich", city: "Munich", country: "Germany", lat: 48.3538, lng: 11.7861 },
  { iata: "BER", name: "Berlin Brandenburg", city: "Berlin", country: "Germany", lat: 52.3667, lng: 13.5033 },
  { iata: "MAD", name: "Adolfo Suárez Madrid–Barajas", city: "Madrid", country: "Spain", lat: 40.4936, lng: -3.5668 },
  { iata: "BCN", name: "Barcelona–El Prat", city: "Barcelona", country: "Spain", lat: 41.2974, lng: 2.0833 },
  { iata: "FCO", name: "Leonardo da Vinci–Fiumicino", city: "Rome", country: "Italy", lat: 41.8003, lng: 12.2389 },
  { iata: "MXP", name: "Milan Malpensa", city: "Milan", country: "Italy", lat: 45.63, lng: 8.7231 },
  { iata: "ZRH", name: "Zurich", city: "Zurich", country: "Switzerland", lat: 47.4647, lng: 8.5492 },
  { iata: "VIE", name: "Vienna International", city: "Vienna", country: "Austria", lat: 48.1103, lng: 16.5697 },
  { iata: "CPH", name: "Copenhagen", city: "Copenhagen", country: "Denmark", lat: 55.618, lng: 12.6508 },
  { iata: "ARN", name: "Stockholm Arlanda", city: "Stockholm", country: "Sweden", lat: 59.6519, lng: 17.9186 },
  { iata: "OSL", name: "Oslo Gardermoen", city: "Oslo", country: "Norway", lat: 60.1939, lng: 11.1004 },
  { iata: "HEL", name: "Helsinki-Vantaa", city: "Helsinki", country: "Finland", lat: 60.3172, lng: 24.9633 },
  { iata: "DUB", name: "Dublin", city: "Dublin", country: "Ireland", lat: 53.4213, lng: -6.2701 },
  { iata: "LIS", name: "Lisbon Humberto Delgado", city: "Lisbon", country: "Portugal", lat: 38.7813, lng: -9.1359 },
  { iata: "ATH", name: "Athens International", city: "Athens", country: "Greece", lat: 37.9364, lng: 23.9445 },
  { iata: "IST", name: "Istanbul Airport", city: "Istanbul", country: "Turkey", lat: 41.2753, lng: 28.7519 },
  { iata: "SVO", name: "Sheremetyevo", city: "Moscow", country: "Russia", lat: 55.9726, lng: 37.4146 },
  { iata: "WAW", name: "Warsaw Chopin", city: "Warsaw", country: "Poland", lat: 52.1657, lng: 20.9671 },
  { iata: "PRG", name: "Václav Havel Prague", city: "Prague", country: "Czechia", lat: 50.1008, lng: 14.26 },
  { iata: "BRU", name: "Brussels", city: "Brussels", country: "Belgium", lat: 50.9014, lng: 4.4844 },

  // Middle East
  { iata: "DXB", name: "Dubai International", city: "Dubai", country: "UAE", lat: 25.2532, lng: 55.3657 },
  { iata: "AUH", name: "Abu Dhabi International", city: "Abu Dhabi", country: "UAE", lat: 24.433, lng: 54.6511 },
  { iata: "DOH", name: "Hamad International", city: "Doha", country: "Qatar", lat: 25.2731, lng: 51.6086 },
  { iata: "RUH", name: "King Khalid International", city: "Riyadh", country: "Saudi Arabia", lat: 24.9576, lng: 46.6988 },
  { iata: "JED", name: "King Abdulaziz International", city: "Jeddah", country: "Saudi Arabia", lat: 21.6796, lng: 39.1565 },
  { iata: "TLV", name: "Ben Gurion", city: "Tel Aviv", country: "Israel", lat: 32.0114, lng: 34.8867 },
  { iata: "CAI", name: "Cairo International", city: "Cairo", country: "Egypt", lat: 30.1219, lng: 31.4056 },

  // Asia
  { iata: "HND", name: "Tokyo Haneda", city: "Tokyo", country: "Japan", lat: 35.5494, lng: 139.7798 },
  { iata: "NRT", name: "Tokyo Narita", city: "Tokyo", country: "Japan", lat: 35.772, lng: 140.3929 },
  { iata: "KIX", name: "Kansai International", city: "Osaka", country: "Japan", lat: 34.4347, lng: 135.244 },
  { iata: "ICN", name: "Incheon International", city: "Seoul", country: "South Korea", lat: 37.4602, lng: 126.4407 },
  { iata: "PEK", name: "Beijing Capital", city: "Beijing", country: "China", lat: 40.0801, lng: 116.5846 },
  { iata: "PKX", name: "Beijing Daxing", city: "Beijing", country: "China", lat: 39.5098, lng: 116.4108 },
  { iata: "PVG", name: "Shanghai Pudong", city: "Shanghai", country: "China", lat: 31.1443, lng: 121.8083 },
  { iata: "CAN", name: "Guangzhou Baiyun", city: "Guangzhou", country: "China", lat: 23.3924, lng: 113.2988 },
  { iata: "HKG", name: "Hong Kong International", city: "Hong Kong", country: "China", lat: 22.308, lng: 113.9185 },
  { iata: "TPE", name: "Taiwan Taoyuan International", city: "Taipei", country: "Taiwan", lat: 25.0777, lng: 121.2328 },
  { iata: "SIN", name: "Singapore Changi", city: "Singapore", country: "Singapore", lat: 1.3644, lng: 103.9915 },
  { iata: "KUL", name: "Kuala Lumpur International", city: "Kuala Lumpur", country: "Malaysia", lat: 2.7456, lng: 101.7099 },
  { iata: "BKK", name: "Suvarnabhumi", city: "Bangkok", country: "Thailand", lat: 13.69, lng: 100.7501 },
  { iata: "CGK", name: "Soekarno–Hatta International", city: "Jakarta", country: "Indonesia", lat: -6.1256, lng: 106.6559 },
  { iata: "MNL", name: "Ninoy Aquino International", city: "Manila", country: "Philippines", lat: 14.5086, lng: 121.0194 },
  { iata: "DEL", name: "Indira Gandhi International", city: "Delhi", country: "India", lat: 28.5562, lng: 77.1 },
  { iata: "BOM", name: "Chhatrapati Shivaji Maharaj International", city: "Mumbai", country: "India", lat: 19.0896, lng: 72.8656 },
  { iata: "BLR", name: "Kempegowda International", city: "Bengaluru", country: "India", lat: 13.1986, lng: 77.7066 },
  { iata: "MAA", name: "Chennai International", city: "Chennai", country: "India", lat: 12.9941, lng: 80.1709 },
  { iata: "HYD", name: "Rajiv Gandhi International", city: "Hyderabad", country: "India", lat: 17.2403, lng: 78.4294 },
  { iata: "SGN", name: "Tan Son Nhat International", city: "Ho Chi Minh City", country: "Vietnam", lat: 10.8188, lng: 106.652 },

  // Oceania
  { iata: "SYD", name: "Sydney Kingsford Smith", city: "Sydney", country: "Australia", lat: -33.9399, lng: 151.1753 },
  { iata: "MEL", name: "Melbourne", city: "Melbourne", country: "Australia", lat: -37.669, lng: 144.8418 },
  { iata: "BNE", name: "Brisbane", city: "Brisbane", country: "Australia", lat: -27.3942, lng: 153.1218 },
  { iata: "PER", name: "Perth", city: "Perth", country: "Australia", lat: -31.9403, lng: 115.9669 },
  { iata: "AKL", name: "Auckland", city: "Auckland", country: "New Zealand", lat: -37.0082, lng: 174.785 },

  // Africa
  { iata: "JNB", name: "O. R. Tambo International", city: "Johannesburg", country: "South Africa", lat: -26.1367, lng: 28.2411 },
  { iata: "CPT", name: "Cape Town International", city: "Cape Town", country: "South Africa", lat: -33.9648, lng: 18.6017 },
  { iata: "ADD", name: "Addis Ababa Bole International", city: "Addis Ababa", country: "Ethiopia", lat: 8.9779, lng: 38.7993 },
  { iata: "NBO", name: "Jomo Kenyatta International", city: "Nairobi", country: "Kenya", lat: -1.3192, lng: 36.9278 },
  { iata: "LOS", name: "Murtala Muhammed International", city: "Lagos", country: "Nigeria", lat: 6.5774, lng: 3.3211 },
  { iata: "CMN", name: "Mohammed V International", city: "Casablanca", country: "Morocco", lat: 33.3675, lng: -7.5898 },
];
