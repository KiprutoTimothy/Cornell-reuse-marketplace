export const seedListings = [
  {
    id: 'l1', title: 'Ergonomic Desk Chair', price: 0, category: 'Furniture', condition: 'Good',
    location: 'North Campus', availability: 'Available now', seller: 'Taylor M.', sellerYear: "Cornell ’26",
    description: 'Comfortable ergonomic desk chair with adjustable height and lumbar support. Minimal wear and ready for pickup.',
    image: 'https://images.unsplash.com/photo-1505797149-35ebcb05a6fd?auto=format&fit=crop&w=900&q=80',
    views: 142, messages: 6, owner: false, status: 'Active', createdAt: '2026-11-20'
  },
  {
    id: 'l2', title: 'Mini Fridge — 3.2 cu ft', price: 50, category: 'Appliances', condition: 'Like New',
    location: 'Collegetown', availability: 'Available now', seller: 'Maya L.', sellerYear: "Cornell ’27",
    description: 'Clean mini fridge, works perfectly. Selling because I am moving out.',
    image: 'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?auto=format&fit=crop&w=900&q=80',
    views: 118, messages: 4, owner: true, status: 'Active', createdAt: '2026-11-19'
  },
  {
    id: 'l3', title: 'IKEA Study Desk', price: 30, category: 'Furniture', condition: 'Good',
    location: 'West Campus', availability: 'Weekend pickup', seller: 'Alex C.', sellerYear: "Cornell ’25",
    description: 'Simple study desk, easy to disassemble and carry. A few cosmetic marks.',
    image: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=900&q=80',
    views: 96, messages: 5, owner: true, status: 'Active', createdAt: '2026-11-18'
  },
  {
    id: 'l4', title: 'STEM Textbook Bundle', price: 40, category: 'Textbooks', condition: 'Good',
    location: 'Olin Library', availability: 'Available now', seller: 'Jamie R.', sellerYear: "Cornell ’26",
    description: 'Calculus, physics, and organic chemistry books. Notes in pencil on a few pages.',
    image: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=900&q=80',
    views: 72, messages: 2, owner: true, status: 'Active', createdAt: '2026-11-16'
  },
  {
    id: 'l5', title: 'Hybrid Commuter Bike', price: 120, category: 'Other', condition: 'Good',
    location: 'Ho Plaza', availability: 'Available now', seller: 'Chris W.', sellerYear: "Cornell ’28",
    description: 'Reliable hybrid bike with recently replaced brakes. Includes lock.',
    image: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&w=900&q=80',
    views: 84, messages: 9, owner: false, status: 'Active', createdAt: '2026-11-15'
  },
  {
    id: 'l6', title: 'Sony Noise-Canceling Headphones', price: 150, category: 'Electronics', condition: 'Like New',
    location: 'Engineering Quad', availability: 'Weekdays', seller: 'Nina K.', sellerYear: "Cornell ’27",
    description: 'Excellent condition, includes hard case and charging cable.',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
    views: 161, messages: 12, owner: false, status: 'Active', createdAt: '2026-11-13'
  }
];

export const donationResources = [
  {
    id: 'r1', name: 'Ithaca ReUse Center', categories: ['Furniture', 'Appliances', 'Electronics', 'Other'],
    accepted: 'Household goods, furniture, electronics, building materials',
    location: 'Ithaca, NY', hours: 'Tue–Sun · daytime hours', contact: 'Local reuse center',
    restrictions: 'Acceptance varies by item and condition.', verified: 'Demo directory entry'
  },
  {
    id: 'r2', name: 'Community Donation Center', categories: ['Clothing', 'Furniture', 'Other'],
    accepted: 'Clothing, furniture, household items, small appliances',
    location: 'Ithaca, NY', hours: 'Mon–Sat', contact: 'Call before drop-off',
    restrictions: 'Items should be clean and reusable.', verified: 'Demo directory entry'
  },
  {
    id: 'r3', name: 'Tompkins Recycling Resource', categories: ['Electronics', 'Other'],
    accepted: 'Electronics, batteries, textiles, selected household materials',
    location: 'Tompkins County, NY', hours: 'Weekdays', contact: 'Check accepted-material guidance',
    restrictions: 'Some materials require special drop-off procedures.', verified: 'Demo directory entry'
  }
];
