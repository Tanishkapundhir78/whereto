import { Place } from '../shared/types';
import { pickPhoto } from './photoLibrary';

const nowIso = new Date().toISOString();

function makePlace(
  id: string,
  name: string,
  city: string,
  citySlug: string,
  neighborhood: string,
  category: Place['category'],
  rating: number,
  hiddenGemScore: number,
  isHiddenGem: boolean,
  moods: Place['moods'],
  bestWeather: Place['bestWeather'],
  bestTimes: Place['bestTimes'],
  budgetTier: Place['budgetTier'],
  avgCostPerPerson: number,
  lat: number,
  lng: number,
  tagline: string,
  bestOrder: string,
  photoUrl?: string
): Place {
  const url = photoUrl || pickPhoto(category, id.split('').reduce((a, c) => a + c.charCodeAt(0), 0));
  return {
    id,
    name,
    city,
    citySlug,
    neighborhood,
    category,
    rating,
    reviewCount: 450 + ((id.length * 137) % 3400),
    hiddenGemScore,
    isHiddenGem,
    moods,
    bestWeather,
    bestTimes,
    budgetTier,
    avgCostPerPerson,
    currency: 'INR',
    currencySymbol: '₹',
    lat,
    lng,
    tagline,
    description: `${tagline} Situated in ${neighborhood}, ${city}.`,
    vibeCheck: tagline,
    bestOrder,
    tags: [citySlug, category, ...moods],
    imageUrl: url,
    photoUrl: url,
    accentGradient: 'from-amber-400 via-rose-400 to-orange-400',
    source: 'curated',
    discoveredAt: nowIso,
  };
}

export const REAL_INDIAN_PLACES: Place[] = [
  // ================= GURUGRAM =================
  makePlace('ggn-1', 'Di Ghent Cafe', 'Gurugram', 'gurugram', 'Cross Point Mall, DLF Phase 4', 'cafe', 4.6, 78, false, ['deep-work', 'cozy'], ['rainy', 'cloudy', 'chilly', 'sunny'], ['morning', 'afternoon'], 'mid', 850, 28.4694, 77.0812, 'Sunlit Belgian-style bakery & specialty coffee house popular with creatives.', 'Iced Pour-Over + Poached Eggs on Bagel'),
  makePlace('ggn-2', 'Roots - Cafe in the Park', 'Gurugram', 'gurugram', 'Sector 29 (Leisure Valley)', 'cafe', 4.5, 84, true, ['cozy', 'chill-social'], ['sunny', 'breezy', 'golden'], ['morning', 'afternoon'], 'pocket', 380, 28.4682, 77.0648, 'Open-air wooden kiosk nestled under Leisure Valley park trees.', 'Ginger Lemon Tea + Poha & Bun Omelette'),
  makePlace('ggn-3', 'Hamoni: Cafe by the Greens', 'Gurugram', 'gurugram', 'CK Farm, Sector 23', 'eatery', 4.6, 86, true, ['main-character', 'romantic', 'chill-social'], ['golden', 'breezy', 'sunny'], ['morning', 'golden-hour', 'night'], 'mid', 780, 28.5083, 77.0532, 'Lush golf-course lawn cafe away from mall chaos.', 'Cold Coffee + Grilled Chicken Pesto Sandwich'),
  makePlace('ggn-4', 'Another Fine Day', 'Gurugram', 'gurugram', 'South Point Mall, Golf Course Rd', 'bookstore', 4.5, 82, true, ['cozy', 'artsy', 'deep-work'], ['rainy', 'cloudy', 'chilly'], ['morning', 'afternoon', 'golden-hour'], 'mid', 620, 28.4481, 77.0994, 'All-day reading cafe stocked with board games, bookshelves & brunch.', 'Cinnamon Pancakes + Cappuccino'),
  makePlace('ggn-5', 'Cocktails & Dreams, Speakeasy', 'Gurugram', 'gurugram', 'Sector 15 Part 2', 'nightlife', 4.6, 88, true, ['late-night', 'romantic'], ['chilly', 'rainy', 'breezy'], ['night', 'late-night'], 'splurge', 1650, 28.4581, 77.0432, 'Prohibition-era jazz bar tucked inside an unassuming Sector 15 basement.', 'Old Fashioned + Live Jazz Set'),
  makePlace('ggn-6', '32nd Avenue Courtyard', 'Gurugram', 'gurugram', 'Sector 15 Part 2, NH48', 'rooftop', 4.7, 74, false, ['main-character', 'chill-social', 'late-night'], ['golden', 'breezy', 'chilly'], ['golden-hour', 'night', 'late-night'], 'splurge', 1400, 28.4596, 77.0398, 'Cobblestone heritage-style promenade lit with fairy lights and bistros.', 'Artisan Gelato + Craft Coffee'),
  makePlace('ggn-7', 'Aravalli Biodiversity Park Trail', 'Gurugram', 'gurugram', 'MG Road / Guru Dronacharya', 'viewpoint', 4.7, 90, true, ['thrill', 'main-character'], ['sunny', 'breezy', 'golden'], ['morning', 'golden-hour'], 'pocket', 50, 28.4812, 77.1058, 'Reclaimed native forest trail with quiet rocky ridges at sunrise and dusk.', 'Morning Walk + Thermos Chai'),

  // ================= UDAIPUR =================
  makePlace('udr-1', 'Jheel’s Ginger Coffee Bar & Bakery', 'Udaipur', 'udaipur', 'Gangaur Ghat', 'cafe', 4.6, 82, false, ['cozy', 'main-character', 'deep-work'], ['sunny', 'cloudy', 'rainy'], ['morning', 'afternoon', 'golden-hour'], 'pocket', 360, 24.5795, 73.6815, 'Lake-edge cafe windows opening directly onto Lake Pichola waters.', 'Cinnamon Roll + Fresh Ginger Espresso', 'https://images.unsplash.com/photo-1695956353120-54ce5e91632b?auto=format&fit=crop&w=800&q=80'),
  makePlace('udr-2', 'Upre by 1559 AD', 'Udaipur', 'udaipur', 'Lake Pichola (Hotel Lake Pichola)', 'rooftop', 4.7, 79, false, ['romantic', 'main-character'], ['golden', 'breezy', 'chilly'], ['golden-hour', 'night'], 'splurge', 1350, 24.5772, 73.6806, 'Candlelit waterfront terrace facing the illuminated City Palace.', 'Rajasthani Laal Maas + Sunset Cooler', 'https://images.unsplash.com/photo-1571586474585-eb06b013a79d?auto=format&fit=crop&w=800&q=80'),
  makePlace('udr-3', 'Ambrai Ghat Waterfront', 'Udaipur', 'udaipur', 'Chandpole / Ambamata', 'viewpoint', 4.8, 76, false, ['romantic', 'main-character', 'chill-social'], ['golden', 'breezy', 'sunny'], ['morning', 'golden-hour', 'night'], 'pocket', 100, 24.5789, 73.6798, 'Historic sandstone steps mirroring Jagdish Temple and Lake Palace.', 'Evening Sit-Out + Kulhad Chai'),
  makePlace('udr-4', 'Bahubali Hills (Badi Lake)', 'Udaipur', 'udaipur', 'Badi Lake Village', 'viewpoint', 4.9, 93, true, ['thrill', 'main-character', 'romantic'], ['golden', 'sunny', 'breezy'], ['morning', 'golden-hour'], 'pocket', 120, 24.6143, 73.6335, 'Short ridge hike above tranquil Badi Lake surrounded by Aravalli hills.', 'Sunrise Hike + Street Chai at Base'),
  makePlace('udr-5', 'Millets of Mewar', 'Udaipur', 'udaipur', 'Hanuman Ghat', 'eatery', 4.6, 85, true, ['cozy', 'chill-social'], ['rainy', 'cloudy', 'sunny'], ['afternoon', 'night'], 'pocket', 420, 24.5781, 73.6792, 'Warm earth-toned kitchen championing organic Rajasthani millet plates.', 'Mewari Thali + Vegan Almond Chai'),
  makePlace('udr-6', 'Sun & Moon Rooftop Cafe', 'Udaipur', 'udaipur', 'Lal Ghat', 'rooftop', 4.5, 84, true, ['chill-social', 'late-night'], ['breezy', 'golden', 'chilly'], ['golden-hour', 'night', 'late-night'], 'pocket', 350, 24.5791, 73.6831, 'Relaxed heritage haveli rooftop popular for acoustic evenings.', 'Masala Chai + Cheese Garlic Naan'),

  // ================= NEW DELHI =================
  makePlace('del-1', 'Blue Tokai Coffee Roasters (Champa Gali)', 'New Delhi', 'new-delhi', 'Saidulajab / Saket', 'cafe', 4.6, 78, false, ['deep-work', 'cozy', 'artsy'], ['rainy', 'cloudy', 'chilly', 'sunny'], ['morning', 'afternoon'], 'mid', 550, 28.5162, 77.2028, 'Fairy-lit craft coffee lane tucked inside Saidulajab studios.', 'Cortado + Almond Croissant'),
  makePlace('del-2', 'AMA Cafe', 'New Delhi', 'new-delhi', 'Majnu Ka Tilla', 'cafe', 4.7, 74, false, ['cozy', 'chill-social'], ['sunny', 'cloudy', 'rainy', 'chilly'], ['morning', 'afternoon', 'golden-hour'], 'pocket', 420, 28.7014, 77.2279, 'Himalayan mud-coffee house famous for fluffy pancakes and warm Tibetan vibes.', 'Himalayan Mud Coffee + Blueberry Pancake'),
  makePlace('del-3', 'Lodhi Art District & Lodhi Garden', 'New Delhi', 'new-delhi', 'Lodhi Colony', 'gallery', 4.8, 86, true, ['artsy', 'main-character', 'romantic'], ['sunny', 'breezy', 'golden'], ['morning', 'afternoon', 'golden-hour'], 'pocket', 100, 28.5919, 77.2197, 'India’s first open-air street art district steps from 15th-century tombs.', 'Mural Walk + Iced Coffee Nearby'),
  makePlace('del-4', 'Perch Wine & Coffee Bar', 'New Delhi', 'new-delhi', 'Khan Market', 'nightlife', 4.6, 80, false, ['romantic', 'late-night', 'deep-work'], ['chilly', 'rainy', 'breezy'], ['afternoon', 'night', 'late-night'], 'splurge', 1450, 28.6001, 77.227, 'Sun-drenched European coffee bar by day, intimate wine lounge by night.', 'Coffee Sangria + Truffle Fries'),
  makePlace('del-5', 'Sunder Nursery Heritage Park', 'New Delhi', 'new-delhi', 'Nizamuddin West', 'hidden-spot', 4.9, 88, true, ['cozy', 'romantic', 'main-character'], ['sunny', 'breezy', 'golden'], ['morning', 'golden-hour'], 'pocket', 150, 28.5947, 77.2454, '16th-century Mughal garden complex with rose beds, lakes, and amphitheatre.', 'Morning Stroll + Fabcafe Lunch'),

  // ================= PUNE =================
  makePlace('pnq-1', 'Third Wave Coffee (Koregaon Park)', 'Pune', 'pune', 'Lane 7, Koregaon Park', 'cafe', 4.5, 72, false, ['deep-work', 'cozy'], ['rainy', 'cloudy', 'sunny'], ['morning', 'afternoon'], 'mid', 480, 18.5362, 73.8939, 'Leafy Koregaon Park roastery made for focused laptop mornings.', 'Sea Salt Mocha + Banana Walnut Cake'),
  makePlace('pnq-2', 'Pagdandi Books Chai Cafe', 'Pune', 'pune', 'Baner', 'bookstore', 4.7, 91, true, ['cozy', 'artsy', 'deep-work'], ['rainy', 'cloudy', 'chilly'], ['morning', 'afternoon', 'golden-hour'], 'pocket', 280, 18.559, 73.7868, 'Independent community bookstore where you sit on cushions with spiced chai.', 'Adrak Chai + Indie Paperback'),
  makePlace('pnq-3', 'Vetal Tekdi Sunset Quarry', 'Pune', 'pune', 'Senapati Bapat Road', 'viewpoint', 4.8, 89, true, ['thrill', 'main-character'], ['golden', 'breezy', 'sunny'], ['morning', 'golden-hour'], 'pocket', 60, 18.5267, 73.8162, 'City-center hill ridge overlooking Pune’s green canopy at sunset.', 'Sunset Trek + Kokum Sharbat'),
  makePlace('pnq-4', 'Vaishali Restaurant', 'Pune', 'pune', 'Fergusson College Road', 'eatery', 4.6, 75, false, ['chill-social', 'cozy'], ['sunny', 'rainy', 'breezy'], ['morning', 'afternoon', 'night'], 'pocket', 260, 18.5204, 73.8414, 'Iconic 70-year-old Pune garden eatery buzzing from 7 AM to late evening.', 'SPDP Chaat + Mysore Masala Dosa'),

  // ================= HYDERABAD =================
  makePlace('hyd-1', 'Roastery Coffee House', 'Hyderabad', 'hyderabad', 'Banjara Hills Road 14', 'cafe', 4.7, 83, false, ['deep-work', 'cozy', 'chill-social'], ['rainy', 'cloudy', 'sunny', 'breezy'], ['morning', 'afternoon', 'golden-hour'], 'mid', 550, 17.4241, 78.4312, 'Converted 1970s bungalow surrounded by bamboo palms and cranberry cold brew.', 'Cranberry Espresso + Herb Fries'),
  makePlace('hyd-2', 'Lamakaan Open Cultural Space', 'Hyderabad', 'hyderabad', 'Banjara Hills Road 1', 'gallery', 4.7, 90, true, ['artsy', 'chill-social'], ['breezy', 'cloudy', 'golden'], ['afternoon', 'golden-hour', 'night'], 'pocket', 180, 17.4193, 78.4488, 'Beloved indie courtyard hosting plays, poetry & piping-hot samosas.', 'Irani Chai + Onion Samosa'),
  makePlace('hyd-3', 'Nimrah Cafe & Bakery', 'Hyderabad', 'hyderabad', 'Charminar Chowk', 'eatery', 4.6, 79, false, ['late-night', 'chill-social', 'thrill'], ['chilly', 'breezy', 'cloudy'], ['morning', 'night', 'late-night'], 'pocket', 140, 17.3614, 78.4744, 'Historic corner overlooking Charminar serving iconic Irani chai & Osmania biscuits.', 'Irani Chai + Warm Osmania Biscuits'),
  makePlace('hyd-4', 'Olive Bistro & Bar', 'Hyderabad', 'hyderabad', 'Durgam Cheruvu, Jubilee Hills', 'rooftop', 4.6, 81, false, ['romantic', 'main-character', 'late-night'], ['golden', 'breezy', 'chilly'], ['golden-hour', 'night', 'late-night'], 'splurge', 1600, 17.4315, 78.3887, 'Whitewashed Mediterranean cliffside courtyard overlooking Secret Lake.', 'Truffle Flatbread + Sunset Aperitivo'),

  // ================= KOLKATA =================
  makePlace('ccu-1', 'Indian Coffee House', 'Kolkata', 'kolkata', 'College Street', 'cafe', 4.4, 80, false, ['artsy', 'cozy', 'chill-social'], ['rainy', 'cloudy', 'chilly'], ['morning', 'afternoon', 'golden-hour'], 'pocket', 180, 22.5767, 88.3629, 'High-ceilinged 19th-century literary hall echoing with adda & filter coffee.', 'Infusion Coffee + Mutton Kabiraji'),
  makePlace('ccu-2', 'Sienna Store & Cafe', 'Kolkata', 'kolkata', 'Hindustan Park, Gariahat', 'cafe', 4.7, 88, true, ['artsy', 'cozy', 'romantic'], ['rainy', 'cloudy', 'sunny'], ['afternoon', 'golden-hour', 'night'], 'mid', 650, 22.5176, 88.3636, 'Handcrafted Bengal ceramics studio paired with farm-to-table plates.', 'Gondhoraj Iced Tea + Smoked Bandel Tartine'),
  makePlace('ccu-3', 'Prinsep Ghat Promenade', 'Kolkata', 'kolkata', 'Strand Road / Hooghly Bank', 'viewpoint', 4.7, 82, false, ['romantic', 'main-character'], ['golden', 'breezy', 'sunny'], ['morning', 'golden-hour', 'night'], 'pocket', 90, 22.5567, 88.3324, 'Greek-Palladian colonnade overlooking Vidyasagar Setu and the Hooghly.', 'Sunset Boat Ride + Kulhad Chai'),

  // ================= CHENNAI =================
  makePlace('maa-1', 'Amethyst Cafe', 'Chennai', 'chennai', 'Royapettah (Whites Road)', 'cafe', 4.6, 85, true, ['cozy', 'romantic', 'artsy'], ['rainy', 'cloudy', 'sunny'], ['morning', 'afternoon', 'golden-hour'], 'mid', 720, 13.0566, 80.2584, 'Restored colonial haveli verandah shaded by century-old rain trees.', 'Cold Coffee + Cinnamon French Toast'),
  makePlace('maa-2', 'Broken Bridge & Elliot’s Beach Walk', 'Chennai', 'chennai', 'Besant Nagar', 'viewpoint', 4.6, 86, true, ['main-character', 'thrill', 'romantic'], ['golden', 'breezy', 'sunny'], ['morning', 'golden-hour'], 'pocket', 80, 13.0002, 80.2738, 'Breezy Adyar estuary bridge ruins & Besant Nagar coastal cafes.', 'Sunrise Walk + Filter Kaapi nearby'),
  makePlace('maa-3', 'Writer’s Cafe', 'Chennai', 'chennai', 'Gopalapuram', 'bookstore', 4.5, 84, true, ['deep-work', 'cozy', 'artsy'], ['rainy', 'cloudy', 'chilly'], ['morning', 'afternoon', 'night'], 'pocket', 380, 13.0507, 80.2557, 'Higginbothams bookstore nook combined with Swiss-style pastries.', 'Swiss Hot Chocolate + Quiche'),

  // ================= MANALI =================
  makePlace('man-1', 'Cafe 1947', 'Manali', 'manali', 'Old Manali (Manalsu River)', 'cafe', 4.5, 79, false, ['cozy', 'chill-social', 'late-night'], ['chilly', 'rainy', 'breezy'], ['afternoon', 'golden-hour', 'night'], 'mid', 650, 32.2572, 77.1778, 'Stone-and-cedar riverside cafe beside the rushing Manalsu stream.', 'Hot Apple Cider + Wood-Fired Pizza'),
  makePlace('man-2', 'Dylan’s Toasted & Roasted Coffee House', 'Manali', 'manali', 'Old Manali Road', 'cafe', 4.6, 86, true, ['cozy', 'artsy', 'deep-work'], ['rainy', 'chilly', 'cloudy'], ['morning', 'afternoon'], 'pocket', 350, 32.2564, 77.1811, 'Acoustic mountain hideaway famous for warm chocolate chip cookies.', 'French Press + Fresh Chocolate Chip Cookie'),
  makePlace('man-3', 'Jogini Waterfall Ridge Trail', 'Manali', 'manali', 'Vashisht Village', 'viewpoint', 4.8, 91, true, ['thrill', 'main-character'], ['sunny', 'breezy', 'golden'], ['morning', 'golden-hour'], 'pocket', 120, 32.2698, 77.1912, 'Pine-scented mountain path above Vashisht leading to cascading falls.', 'Trail Trek + Pahadi Maggi & Chai'),

  // ================= KOCHI =================
  makePlace('cok-1', 'Kashi Art Cafe', 'Kochi', 'kochi', 'Burgher Street, Fort Kochi', 'gallery', 4.6, 85, true, ['artsy', 'cozy', 'romantic'], ['rainy', 'cloudy', 'sunny'], ['morning', 'afternoon', 'golden-hour'], 'mid', 480, 9.9658, 76.2421, '18th-century Dutch courtyard blending contemporary art with banana-cinnamon cake.', 'Chocolate Cake + Iced Coffee'),
  makePlace('cok-2', 'Loafers Corner Cafe (Princess Street)', 'Kochi', 'kochi', 'Princess Street, Fort Kochi', 'cafe', 4.5, 83, true, ['cozy', 'deep-work', 'chill-social'], ['rainy', 'cloudy', 'breezy'], ['morning', 'afternoon'], 'pocket', 340, 9.9669, 76.2414, 'Balcony seating above Fort Kochi’s oldest cobbled heritage street.', 'Banana Bread + Cold Brew'),
  makePlace('cok-3', 'Fort Kochi Chinese Fishing Nets Promenade', 'Kochi', 'kochi', 'Vasco da Gama Square', 'viewpoint', 4.7, 77, false, ['main-character', 'romantic'], ['golden', 'breezy', 'sunny'], ['morning', 'golden-hour'], 'pocket', 90, 9.9685, 76.2429, 'Iconic cantilevered teak fishing nets silhouetted against Arabian Sea dusk.', 'Fresh Lime Soda + Sunset Stroll'),

  // ================= RISHIKESH =================
  makePlace('ris-1', 'Beatles Ashram (Chaurasi Kutia)', 'Rishikesh', 'rishikesh', 'Swargashram', 'hidden-spot', 4.7, 89, true, ['artsy', 'main-character', 'cozy'], ['sunny', 'breezy', 'cloudy'], ['morning', 'afternoon', 'golden-hour'], 'pocket', 200, 30.1157, 78.3133, 'Overgrown forest domes covered in vibrant street murals above the Ganga.', 'Mural Walk + Quiet Forest Courtyard'),
  makePlace('ris-2', 'Little Buddha Cafe', 'Rishikesh', 'rishikesh', 'Laxman Jhula', 'cafe', 4.5, 81, false, ['chill-social', 'cozy', 'romantic'], ['golden', 'breezy', 'sunny'], ['morning', 'afternoon', 'golden-hour'], 'pocket', 360, 30.1272, 78.3302, 'Treehouse-style river balcony overlooking emerald Ganga rapids.', 'Avocado Sandwich + Ginger Honey Lemon Tea'),

  // ================= PONDICHERRY =================
  makePlace('pny-1', 'Coromandel Cafe', 'Pondicherry', 'pondicherry', 'Romain Rolland St, White Town', 'cafe', 4.6, 82, false, ['romantic', 'cozy', 'main-character'], ['sunny', 'breezy', 'rainy'], ['morning', 'afternoon', 'golden-hour'], 'mid', 720, 11.9336, 79.8351, 'Rose-pink French colonial villa garden with wrought-iron lanterns.', 'Rose Pistachio Croissant + Cold Brew'),
  makePlace('pny-2', 'Promenade Beach & Le Cafe', 'Pondicherry', 'pondicherry', 'Goubert Avenue', 'viewpoint', 4.7, 78, false, ['main-character', 'late-night', 'romantic'], ['breezy', 'golden', 'chilly'], ['morning', 'golden-hour', 'night', 'late-night'], 'pocket', 160, 11.9339, 79.8364, 'Vehicle-free basalt sea-wall promenade open for 24-hour sea-breeze walks.', 'Midnight Espresso + Bay of Bengal Walk'),

  // ================= CHANDIGARH =================
  makePlace('ixc-1', 'Backpackers Cafe', 'Chandigarh', 'chandigarh', 'Sector 9-D', 'cafe', 4.5, 79, false, ['cozy', 'deep-work', 'chill-social'], ['rainy', 'cloudy', 'sunny'], ['morning', 'afternoon'], 'mid', 580, 30.7429, 76.7878, 'Travel-themed all-day breakfast bistro in Sector 9’s inner market.', 'Nutella Waffle + Iced Americano'),
  makePlace('ixc-2', 'Sukhna Lake Promenade', 'Chandigarh', 'chandigarh', 'Sector 1', 'viewpoint', 4.8, 82, false, ['main-character', 'romantic', 'thrill'], ['golden', 'breezy', 'sunny'], ['morning', 'golden-hour'], 'pocket', 80, 30.7421, 76.8188, 'Mirror-still Shivalik foothill reservoir framed by sculptural trees.', 'Golden Hour Walk + Lemon Soda'),

  // ================= SHILLONG =================
  makePlace('shl-1', 'Dylan’s Cafe', 'Shillong', 'shillong', 'Rilbong Point', 'cafe', 4.7, 88, true, ['cozy', 'artsy', 'late-night'], ['rainy', 'chilly', 'cloudy'], ['afternoon', 'golden-hour', 'night'], 'mid', 480, 25.5698, 91.8742, 'Tribute cafe to Bob Dylan celebrating Shillong’s indie rock soul.', 'Smoked Pork Platter + Hot Chocolate'),
  makePlace('shl-2', 'Laitlum Canyons', 'Shillong', 'shillong', 'East Khasi Hills', 'viewpoint', 4.9, 94, true, ['thrill', 'main-character', 'romantic'], ['sunny', 'breezy', 'golden'], ['morning', 'golden-hour'], 'pocket', 100, 25.4488, 91.9089, 'Dramatic cloud-swept gorge ridge overlooking emerald Khasi valleys.', 'Hilltop Walk + Local Khasi Red Tea'),

  // ================= VARANASI =================
  makePlace('vns-1', 'Brown Bread Bakery (Dashashwamedh)', 'Varanasi', 'varanasi', 'Bansphatak / Dashashwamedh', 'rooftop', 4.5, 83, true, ['cozy', 'artsy'], ['sunny', 'golden', 'breezy'], ['morning', 'afternoon', 'golden-hour'], 'pocket', 350, 25.3075, 83.0098, 'Organic rooftop terrace above the old city serving warm apple strudel.', 'Organic Masala Chai + Apple Strudel'),
  makePlace('vns-2', 'Assi Ghat Sunrise Steps', 'Varanasi', 'varanasi', 'Assi Ghat', 'viewpoint', 4.9, 80, false, ['main-character', 'romantic'], ['golden', 'sunny', 'breezy'], ['morning', 'golden-hour', 'night'], 'pocket', 60, 25.2896, 83.0067, 'Southernmost stone steps famous for Subah-e-Banaras dawn concerts & boat rides.', 'Dawn Boat + Kulhad Chai'),

  // ================= AGRA =================
  makePlace('agr-1', 'Sheroes Hangout Cafe', 'Agra', 'agra', 'Fatehabad Road', 'cafe', 4.8, 88, true, ['cozy', 'artsy', 'chill-social'], ['sunny', 'rainy', 'cloudy'], ['morning', 'afternoon', 'golden-hour'], 'pocket', 320, 27.1629, 78.0421, 'Inspiring survivor-run cafe & reading corner near Taj East Gate.', 'Cold Coffee + Fresh Sandwich'),
  makePlace('agr-2', 'Mehtab Bagh Sunset Garden', 'Agra', 'agra', 'Across Yamuna River', 'viewpoint', 4.8, 86, true, ['romantic', 'main-character'], ['golden', 'breezy', 'sunny'], ['golden-hour'], 'pocket', 150, 27.1801, 78.0422, 'Charbagh moonlight garden facing the Taj Mahal across the Yamuna at dusk.', 'Sunset Viewing + Garden Walk', 'https://images.unsplash.com/photo-1585135497273-1a86b09fe70e?auto=format&fit=crop&w=800&q=80'),

  // ================= SHIMLA =================
  makePlace('slv-1', 'Wake & Bake Cafe', 'Shimla', 'shimla', 'The Mall Road', 'cafe', 4.6, 81, false, ['cozy', 'deep-work'], ['chilly', 'rainy', 'cloudy'], ['morning', 'afternoon', 'golden-hour'], 'pocket', 420, 31.1045, 77.1712, 'Timber-framed attic cafe with tall windows over Mall Road.', 'Crepes + Ginger Lemon Honey'),
  makePlace('slv-2', 'Summer Hill Pine Walk', 'Shimla', 'shimla', 'Summer Hill', 'viewpoint', 4.7, 89, true, ['main-character', 'romantic'], ['sunny', 'breezy', 'golden'], ['morning', 'golden-hour'], 'pocket', 50, 31.1112, 77.1394, 'Quiet cedar-lined ridge walk away from the main Mall crowd.', 'Morning Pine Stroll'),

  // ================= JODHPUR =================
  makePlace('jdh-1', 'Stepwell Cafe (Toorji Ka Jhalra)', 'Jodhpur', 'jodhpur', 'Makrana Mohalla', 'cafe', 4.6, 85, true, ['main-character', 'cozy', 'romantic'], ['golden', 'sunny', 'breezy'], ['morning', 'afternoon', 'golden-hour'], 'mid', 520, 26.2966, 73.0226, 'Sandstone terrace looking down into the 1740s carved royal stepwell.', 'Iced Latte + Paneer Tikka Sandwich'),
  makePlace('jdh-2', 'Pachetia Hill Sunset Point', 'Jodhpur', 'jodhpur', 'Old Blue City', 'viewpoint', 4.8, 92, true, ['thrill', 'main-character'], ['golden', 'breezy', 'sunny'], ['morning', 'golden-hour'], 'pocket', 60, 26.2951, 73.0168, 'Hidden indigo-lane climb framing Mehrangarh Fort over the Blue City.', 'Dusk Climb + Mirchi Bada nearby'),

  // ================= AHMEDABAD =================
  makePlace('amd-1', 'Project Otenga', 'Ahmedabad', 'ahmedabad', 'Vastrapur / CEPT Lane', 'cafe', 4.6, 84, true, ['artsy', 'deep-work', 'cozy'], ['rainy', 'cloudy', 'sunny'], ['morning', 'afternoon', 'golden-hour'], 'mid', 480, 23.0372, 72.5484, 'Design-school favorite nestled among banyan trees beside CEPT University.', 'Vietnamese Cold Coffee + Bun Maskaa'),
  makePlace('amd-2', 'Sabarmati Riverfront Promenade', 'Ahmedabad', 'ahmedabad', 'Paldi / Usmanpura', 'viewpoint', 4.7, 79, false, ['main-character', 'chill-social', 'romantic'], ['golden', 'breezy', 'chilly'], ['golden-hour', 'night'], 'pocket', 60, 23.0235, 72.5754, 'Breezy riverwalk lit up after dusk with cycle lanes & flower park.', 'Evening Cycle + Street Chai'),

  // ================= INDORE =================
  makePlace('idr-1', 'Chapter One Coffee', 'Indore', 'indore', 'Vijay Nagar', 'cafe', 4.6, 83, true, ['deep-work', 'cozy'], ['rainy', 'cloudy', 'sunny'], ['morning', 'afternoon', 'golden-hour'], 'mid', 460, 22.7533, 75.8937, 'Minimalist craft roastery with sunlit desks and house-baked croissants.', 'Iced Cortado + Almond Croissant'),
  makePlace('idr-2', 'Sarafa Bazaar Night Street', 'Indore', 'indore', 'Old Indore', 'eatery', 4.8, 76, false, ['late-night', 'chill-social', 'thrill'], ['breezy', 'chilly', 'cloudy'], ['night', 'late-night'], 'pocket', 220, 22.7176, 75.8548, 'Jewelry lane that transforms at 8 PM into India’s wildest midnight food market.', 'Bhutte Ka Kees + Garadu + Malpua'),

  // ================= BHOPAL =================
  makePlace('bho-1', 'Indian Coffee House (Lake View)', 'Bhopal', 'bhopal', 'VIP Road / Upper Lake', 'cafe', 4.5, 81, false, ['cozy', 'chill-social'], ['sunny', 'breezy', 'rainy'], ['morning', 'afternoon', 'golden-hour'], 'pocket', 220, 23.2554, 77.3822, 'Retro filter-coffee veranda staring across Bhopal’s massive Upper Lake.', 'Filter Coffee + Masala Dosa'),
  makePlace('bho-2', 'Bharat Bhavan Terraces', 'Bhopal', 'bhopal', 'Shamla Hills', 'gallery', 4.8, 90, true, ['artsy', 'main-character', 'romantic'], ['golden', 'breezy', 'sunny'], ['afternoon', 'golden-hour'], 'pocket', 120, 23.2498, 77.3886, 'Charles Correa’s terraced lakefront arts center with amphitheatres and galleries.', 'Gallery Hop + Sunset Lake View'),

  // ================= MYSURU =================
  makePlace('myq-1', 'Depth N Green', 'Mysuru', 'mysuru', 'Gokulam 3rd Stage', 'cafe', 4.6, 86, true, ['cozy', 'deep-work'], ['rainy', 'cloudy', 'sunny'], ['morning', 'afternoon'], 'pocket', 340, 12.3264, 76.6251, 'Quiet plant-filled yoga-neighborhood cafe serving vegan bowls and espresso.', 'Filter Cold Brew + Banana Walnut Muffin'),
  makePlace('myq-2', 'Kukkarahalli Lake Canopy Path', 'Mysuru', 'mysuru', 'Manasagangotri', 'viewpoint', 4.8, 88, true, ['main-character', 'romantic'], ['golden', 'breezy', 'sunny'], ['morning', 'golden-hour'], 'pocket', 50, 12.3106, 76.6305, 'Pelican-dotted heritage lake ringed by towering rain trees.', 'Morning Walk + Mylari Dosa nearby'),

  // ================= SRINAGAR =================
  makePlace('sxr-1', 'Chai Jaai', 'Srinagar', 'srinagar', 'Residency Road, Jhelum Bank', 'cafe', 4.7, 86, true, ['cozy', 'artsy', 'romantic'], ['chilly', 'rainy', 'cloudy'], ['morning', 'afternoon', 'golden-hour'], 'mid', 520, 34.0736, 74.8124, 'Walnut-wood Kashmiri tearoom overlooking the Jhelum River.', 'Saffron Kahwa + Walnut Fudge'),
  makePlace('sxr-2', 'Nigeen Lake Sunset Shikara', 'Srinagar', 'srinagar', 'Nigeen', 'viewpoint', 4.9, 91, true, ['romantic', 'main-character'], ['golden', 'breezy', 'sunny'], ['morning', 'golden-hour'], 'mid', 600, 34.1225, 74.8321, 'Dal Lake’s quieter, mirror-still sister surrounded by willow trees.', 'Dusk Shikara + Noon Chai'),

  // ================= LEH =================
  makePlace('ixl-1', 'Bon Appetit Rooftop', 'Leh', 'leh', 'Changspa Road', 'rooftop', 4.6, 84, true, ['main-character', 'cozy', 'romantic'], ['sunny', 'breezy', 'golden'], ['afternoon', 'golden-hour', 'night'], 'mid', 650, 34.1672, 77.5794, 'Garden terrace facing Stok Kangri peaks with wood-fired pizza.', 'Apricot Juice + Thukpa'),
  makePlace('ixl-2', 'Shanti Stupa Twilight Steps', 'Leh', 'leh', 'Chanspa Hilltop', 'viewpoint', 4.9, 82, false, ['main-character', 'thrill', 'romantic'], ['golden', 'breezy', 'chilly'], ['morning', 'golden-hour'], 'pocket', 80, 34.1731, 77.5752, 'White-domed hilltop overlooking the entire Leh valley bathed in dusk light.', 'Sunset Climb + Butter Tea nearby'),
];
