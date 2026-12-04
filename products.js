// Shop content. Edit this file to change what the site shows.
window.SITE = {
  name: 'Unnamed Petals',
  byline: 'by Amritha',
  // WhatsApp number with country code, digits only, e.g. '919876543210'
  phone: '919995892062',
  // The admin passcode is NOT stored here. It is the ADMIN_PASSCODE setting of the Vercel project.
  // Banner shown above the header
  notices: [
    'We ship worldwide',
    'Delivery anywhere in Kochi via Porter',
    'Same-day delivery available',
    'Customised orders welcome'
  ],
  // Story: separate paragraphs with a blank line (\n\n)
  story: "I'm Amritha, and I've been into art for as long as I can remember, since I was a kid. I love collecting art supplies, and on Sundays you'll usually find me in an art store.\n\nMy room is a mess most of the time, covered in everything I'm working on, and honestly that's exactly the point. I enjoy whimsical things, and that's what you'll find here.",
  contact: 'WhatsApp +91 99958 92062'
};

// category: 'bouquet' | 'ornament' | any new word (it gets its own nav link)
// price is in rupees, discount is a percentage (0 = none)
// optional: images: ['assets/photo.jpg', ...] (up to 5), video: 'assets/clip.mp4'
window.PRODUCTS = [
  { id: 's1', category: 'bouquet',  name: 'Blush Garden',       price: 1800, discount: 0,  desc: 'Soft roses and seasonal stems, hand-tied and wrapped in kraft paper.' },
  { id: 's2', category: 'bouquet',  name: 'Marigold Morning',   price: 1200, discount: 15, desc: 'A warm, loose bunch in golds and oranges for bright mornings.' },
  { id: 's3', category: 'bouquet',  name: 'Daisy Posy',         price: 900,  discount: 5,  desc: 'A small, cheerful posy of daisies tied with twine.' },
  { id: 's4', category: 'ornament', name: 'Sage Glass Orb',     price: 650,  discount: 0,  desc: 'A hand-finished glass ornament in muted sage with a gold cap.' },
  { id: 's5', category: 'ornament', name: 'Rose Keepsake',      price: 750,  discount: 20, desc: 'A rose-toned hanging ornament, packed in a small box.' },
  { id: 's6', category: 'ornament', name: 'Rainbow Suncatcher', price: 550,  discount: 0,  desc: 'A little suncatcher that throws colour across the room.' }
];

// Customer photos / videos for the testimonials strip, e.g.
// { type: 'video', src: 'assets/review1.mp4' } or { type: 'image', src: 'assets/review2.jpg' }
window.TESTIMONIALS = [];
