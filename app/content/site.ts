// Business details, shared by the HTML pages, the .md pages and the structured
// data so they never drift apart. The site's texts are in app/i18n.

export const site = {
  name: "Cakely",
  description:
    "Cakely is an artisan bakery in Amsterdam making premium mini layer cakes, freshly made and delivered straight to your door.",
  email: "contact@trycakely.com",
  phone: "+31 649816530",
  phoneHref: "tel:+31649816530",
  supportHours: "Mon-Fri 9am-5pm",
  address: {
    street: "",
    city: "Amsterdam",
    region: "North Holland",
    country: "NL",
    display: "Amsterdam, North Holland",
  },
  logo: "/images/logo.svg",
  favicon: "/favicon.png",
  ogImage: "/images/hero-1.jpg",
  // Must match the delivery rate set in Hostinger, which is what checkout charges.
  shippingPrice: 390,
  // Roughly where pickup is, shown at checkout. Customers get the exact address after ordering.
  pickupArea: "in central Amsterdam, just west of Central Station",
  socials: {
    instagram: "https://www.instagram.com/trycakely",
    tiktok: "https://www.tiktok.com/@trycakely",
    whatsapp: "https://wa.me/31649816530",
    instagramDm: "https://ig.me/m/trycakely",
  },
} as const;
