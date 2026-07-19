export const mockStats = {
  totalDonationsKg: 14250,
  mealsDistributed: 11400,
  activeNGOs: 48,
  partnerRestaurants: 82,
  co2ReducedKg: 3560,
};

export const mockDonations = [
  {
    id: "don-001",
    restaurantName: "The Green Bistro",
    restaurantId: "rest-01",
    foodType: "Veg Meals (Rice & Curry)",
    quantity: "25 Portions",
    expiryTime: "2 hours left",
    status: "Available",
    createdAt: "2026-07-17T22:30:00Z",
    image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60",
    description: "Freshly prepared extra buffet lunch containers. Kept continuously under refrigeration.",
    location: "Downtown Core, Block B",
    distance: "1.2 km"
  },
  {
    id: "don-002",
    restaurantName: "Grand Plaza Hotel",
    restaurantId: "rest-02",
    foodType: "Assorted Pastries & Bread",
    quantity: "8 Kg",
    expiryTime: "5 hours left",
    status: "Accepted",
    ngoName: "Hope Shelter & Kitchen",
    createdAt: "2026-07-17T21:15:00Z",
    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=500&auto=format&fit=crop&q=60",
    description: "High-quality morning baked goods untouched from the continental breakfast service.",
    location: "West End Boulevard",
    distance: "3.4 km"
  },
  {
    id: "don-003",
    restaurantName: "Urban Tacos",
    restaurantId: "rest-03",
    foodType: "Pre-packaged Tortilla Kits",
    quantity: "40 Items",
    expiryTime: "1 hour left",
    status: "Available",
    createdAt: "2026-07-17T23:10:00Z",
    image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&auto=format&fit=crop&q=60",
    description: "Unsold pre-assembled ingredient packs. Ready to distribute immediately.",
    location: "Financial District",
    distance: "0.8 km"
  }
];

export const mockUsers = {
  restaurant: {
    id: "rest-01",
    name: "The Green Bistro",
    email: "manager@greenbistro.com",
    role: "restaurant",
    avatar: "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=150&auto=format&fit=crop&q=60",
    joinedDate: "Jan 2026",
    address: "102 Emerald Way, City Center",
    impactScore: 92
  },
  ngo: {
    id: "ngo-01",
    name: "Hope Shelter & Kitchen",
    email: "distribution@hopeshelter.org",
    role: "ngo",
    avatar: "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=150&auto=format&fit=crop&q=60",
    joinedDate: "Mar 2025",
    address: "404 Unity Street, Sector 4",
    verified: true
  }
};