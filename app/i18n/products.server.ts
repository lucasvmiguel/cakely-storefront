import type { Product } from "~/lib/catalog";
import type { Locale } from "./locales";

// Product texts come from Hostinger, which only has English. These are their
// translations, keyed by the exact English text (a title, a subtitle or one
// paragraph of a description). When a text changes in Hostinger its old
// translation no longer matches, so the site shows the new English text until
// it is translated here: a customer never reads an outdated translation.
//
// Allergen lines ("Allergen: Gluten, Milk") are translated word by word, so
// they stay right when the list changes.

type Translated = Record<Exclude<Locale, "en">, string>;

const TEXTS: Record<string, Translated> = {
  // Titles
  "Birthday Special": { nl: "Verjaardagsspecial", "pt-BR": "Especial de Aniversário" },
  "Dulce de Leche": { nl: "Dulce de Leche", "pt-BR": "Doce de Leite" },
  Lemon: { nl: "Citroen", "pt-BR": "Limão" },
  Coconut: { nl: "Kokos", "pt-BR": "Coco" },
  "Cookies & Cream": { nl: "Cookies & Cream", "pt-BR": "Cookies & Cream" },
  "Chocofudge Brigadeiro": { nl: "Chocofudge Brigadeiro", "pt-BR": "Brigadeiro Chocofudge" },

  // Flavours (SKU_EXTRAS in lib/catalog)
  Chocolate: { nl: "Chocolade", "pt-BR": "Chocolate" },
  Cookies: { nl: "Koekjes", "pt-BR": "Cookies" },
  "Caramelized Milk": { nl: "Gekaramelliseerde melk", "pt-BR": "Doce de leite" },

  // Subtitles
  "Make birthdays extra sweet with a basket of 10 handmade mini cakes, perfect for sharing and celebrating": {
    nl: "Maak verjaardagen extra zoet met een mandje van 10 handgemaakte mini-taartjes, perfect om te delen en te vieren",
    "pt-BR": "Deixe os aniversários ainda mais doces com uma cesta de 10 bolos de pote artesanais, perfeita para compartilhar e comemorar",
  },
  "Savour the smooth caramel richness of our traditional Dulce de Leche mini cake": {
    nl: "Geniet van de zachte, volle karamelsmaak van ons traditionele mini-taartje met dulce de leche",
    "pt-BR": "Saboreie a riqueza cremosa do caramelo no nosso tradicional bolo de pote de doce de leite",
  },
  "Discover the creamy, refreshing taste of our Lemon Cake": {
    nl: "Ontdek de romige, frisse smaak van ons citroentaartje",
    "pt-BR": "Descubra o sabor cremoso e refrescante do nosso bolo de limão",
  },
  "Get ready to fall in love with our Coconut mini cake": {
    nl: "Op dit mini-taartje met kokos word je gegarandeerd verliefd",
    "pt-BR": "Prepare-se para se apaixonar pelo nosso bolo de pote de coco",
  },
  "Dive into pure joy with our Cookies and Cream mini cake": {
    nl: "Puur geluk: ons mini-taartje met cookies en cream",
    "pt-BR": "Mergulhe na pura alegria do nosso bolo de pote de cookies and cream",
  },
  "Indulge in the rich, creamy texture of our chocolate Brigadeiro mini cake": {
    nl: "Geniet van de volle, romige textuur van ons mini-taartje met chocoladebrigadeiro",
    "pt-BR": "Delicie-se com a textura rica e cremosa do nosso bolo de pote de brigadeiro de chocolate",
  },

  // Description paragraphs
  "Celebrate with our Birthday Special: a basket of 10 handmade mini cakes. Individually portioned and ready to share, they’re a sweet treat for gathering friends and family around the birthday table.": {
    nl: "Vier het met onze Verjaardagsspecial: een mandje met 10 handgemaakte mini-taartjes. Per stuk geportioneerd en klaar om te delen: een zoete traktatie om vrienden en familie rond de verjaardagstafel te verzamelen.",
    "pt-BR": "Comemore com o nosso Especial de Aniversário: uma cesta com 10 bolos de pote artesanais. Em porções individuais e prontos para compartilhar, são um doce convite para reunir amigos e família em volta da mesa de aniversário.",
  },
  "Savour the smooth caramel richness of our traditional Dulce de Leche mini cake, expertly handmade with soft, moist cake layers and a luscious, creamy filling. Each portion delivers the comforting, indulgent flavour of classic Dulce de Leche, making it a delightful treat for any occasion.": {
    nl: "Geniet van de zachte, volle karamelsmaak van ons traditionele mini-taartje met dulce de leche, vakkundig met de hand gemaakt met zachte, smeuïge laagjes en een heerlijk romige vulling. Elke portie heeft de vertrouwde, verwennende smaak van klassieke dulce de leche: een heerlijke traktatie voor elke gelegenheid.",
    "pt-BR": "Saboreie a riqueza cremosa do caramelo no nosso tradicional bolo de pote de doce de leite, feito à mão com capricho, com camadas macias e úmidas e um recheio cremoso irresistível. Cada porção traz o sabor aconchegante e indulgente do clássico doce de leite, uma delícia para qualquer ocasião.",
  },
  "Discover the creamy, refreshing taste of our Lemon Cake—a delightful dessert that brings sunshine to every bite. Featuring moist, tender cake infused with zesty lemon flavor, this treat offers the perfect balance of sweetness and citrus tang.": {
    nl: "Ontdek de romige, frisse smaak van ons citroentaartje: een heerlijk dessert met zonneschijn in elke hap. Zacht en smeuïg, met een sprankelende citroensmaak en de perfecte balans tussen zoet en fris.",
    "pt-BR": "Descubra o sabor cremoso e refrescante do nosso bolo de limão, uma sobremesa deliciosa que traz um raio de sol a cada mordida. Com massa úmida e macia e um toque cítrico de limão, oferece o equilíbrio perfeito entre o doce e o azedinho.",
  },
  "Get ready to fall in love with our Coconut mini cake! It’s packed with creamy coconut goodness and fluffy cake layers that make every bite so good you’ll want more. A fun and tasty treat that’s perfect for any time you need a little sweet!": {
    nl: "Op ons mini-taartje met kokos word je gegarandeerd verliefd! Boordevol romige kokos en luchtige laagjes, zo lekker dat je na elke hap meer wilt. Een vrolijke, smaakvolle traktatie voor elk moment waarop je zin hebt in iets zoets!",
    "pt-BR": "Prepare-se para se apaixonar pelo nosso bolo de pote de coco! Ele é recheado de coco cremoso e tem camadas fofinhas que fazem cada mordida pedir mais uma. Uma delícia divertida, perfeita para quando bate aquela vontade de doce!",
  },
  "Dive into pure joy with our Cookies and Cream mini cake! Super creamy layers meet crunchy cookie bits for a playful, irresistible treat that’s perfect anytime you need a sweet pick-me-up.": {
    nl: "Puur geluk: ons mini-taartje met cookies en cream! Superromige laagjes en knapperige stukjes koek maken er een speelse, onweerstaanbare traktatie van, perfect als je even iets zoets kunt gebruiken.",
    "pt-BR": "Mergulhe na pura alegria do nosso bolo de pote de cookies and cream! Camadas supercremosas encontram pedacinhos crocantes de cookie em uma delícia divertida e irresistível, perfeita para quando você precisa de um docinho para animar o dia.",
  },
  "Indulge in the rich, creamy texture of our chocolate Brigadeiro mini cake, expertly handmade to deliver a moist and inviting chocolate experience. Each portion is perfectly balanced to satisfy your sweet cravings with the authentic taste of traditional Brazilian Brigadeiro, making it an ideal treat for any occasion.": {
    nl: "Geniet van de volle, romige textuur van ons mini-taartje met chocoladebrigadeiro, vakkundig met de hand gemaakt voor een smeuïge, verleidelijke chocolade-ervaring. Elke portie is perfect in balans en stilt je zoete trek met de authentieke smaak van traditionele Braziliaanse brigadeiro: ideaal voor elke gelegenheid.",
    "pt-BR": "Delicie-se com a textura rica e cremosa do nosso bolo de pote de brigadeiro de chocolate, feito à mão com capricho para uma experiência úmida e convidativa de chocolate. Cada porção tem o equilíbrio perfeito para matar a vontade de doce com o sabor autêntico do tradicional brigadeiro brasileiro, ideal para qualquer ocasião.",
  },
};

const ALLERGENS: Record<string, Translated> = {
  gluten: { nl: "gluten", "pt-BR": "glúten" },
  wheat: { nl: "tarwe", "pt-BR": "trigo" },
  milk: { nl: "melk", "pt-BR": "leite" },
  eggs: { nl: "eieren", "pt-BR": "ovos" },
  egg: { nl: "ei", "pt-BR": "ovo" },
  soy: { nl: "soja", "pt-BR": "soja" },
  nuts: { nl: "noten", "pt-BR": "castanhas e nozes" },
  peanuts: { nl: "pinda's", "pt-BR": "amendoim" },
  almonds: { nl: "amandelen", "pt-BR": "amêndoas" },
  hazelnuts: { nl: "hazelnoten", "pt-BR": "avelãs" },
  sesame: { nl: "sesam", "pt-BR": "gergelim" },
};
const ALLERGEN_LABEL: Translated = { nl: "Allergenen", "pt-BR": "Alérgenos" };

/** Null when there is no translation. */
function translate(text: string, locale: keyof Translated): string | null {
  const allergens = /^Allergens?: ([^.]+)$/i.exec(text);
  if (allergens) {
    const names = allergens[1].split(",").map((a) => ALLERGENS[a.trim().toLowerCase()]?.[locale]);
    // One unknown allergen and the whole line stays in English.
    return names.every(Boolean) ? `${ALLERGEN_LABEL[locale]}: ${names.join(", ")}` : null;
  }
  return Object.hasOwn(TEXTS, text) ? TEXTS[text][locale] : null;
}

/** The product with its texts in `locale`, where translated. `names` keeps the
 *  English ones, for the order and for analytics. */
export function localizeProduct(p: Product, locale: Locale): Product {
  if (locale === "en") return p;
  const text = (s: string) => translate(s.trim(), locale) ?? s;
  return {
    ...p,
    title: text(p.title),
    subtitle: text(p.subtitle),
    flavour: p.flavour && text(p.flavour),
    descriptionHtml: p.descriptionHtml.replace(/<p>([^<]+)<\/p>/g, (_, s: string) => `<p>${text(s)}</p>`),
  };
}
